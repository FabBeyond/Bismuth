import discord
from discord import app_commands
from discord.ext import commands, tasks
import random
import time

from utils.utils import guild_module_active

MAX_COOLDOWN = 3600
CURVES = {
    "linear": lambda n, p: p["[x_per_level"] * n,
    "quadratic": lambda n, p:  p["a"] * n * n + p["b"] * n
}

class Levels(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot
        self._last_grant: dict[tuple[int, int], float] = {}
        self.prune_cooldowns.start()

    def xp_for_level(self, n: int, s: dict):
        return CURVES[s["curve_type"]](n, s["curve_params"])

    def level_for_xp(self, xp: int, s: dict):
        lo, hi = 0, 1
        while self.xp_for_level(hi, s) <= xp:
            lo, hi = hi, hi *2
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if self.xp_for_level(mid, s) <= xp:
                lo = mid
            else:
                hi = mid

        return lo

    def level_progress(self, xp: int, s: dict):
        level = self.level_for_xp(xp, s)
        return xp, level, self.xp_for_level(level + 1, s) - xp

    async def cog_unload(self):
        self.prune_cooldowns.cancel()

    def _on_cooldown(self, guild_id: int, user_id: int, cooldown: int):
        key = (guild_id, user_id)
        now = time.monotonic()
        last = self._last_grant.get(key)
        if last is not None and now - last < cooldown:
            return True

        self._last_grant[key] = now
        return False

    @tasks.loop(minutes=10)
    async def prune_cooldowns(self):
        cutoff = time.monotonic() - MAX_COOLDOWN
        self._last_grant = {k: t for k, t in self._last_grant.items() if t > cutoff}

    @commands.Cog.listener()
    async def on_message(self, message: discord.Message):
        member = message.author
        if message.author.bot or not isinstance(member, discord.Member):
            return

        gid = message.guild.id
        if not await self.bot.settings.module_active(gid, "levels"):
            return
        s = await self.bot.settings.get("level_settings", gid)

        if self._on_cooldown(gid, message.author.id, s["cooldown"]):
            return

        gained = random.randint(s["xp_min"], s["xp_max"])
        new_xp = await self.bot.pool.fetchval(
            """
            INSERT INTO member_xp (guild_id, user_id, xp)
            VALUES ($1, $2, $3)
            ON CONFLICT (guild_id, user_id)
            DO UPDATE SET xp = member_xp.xp + EXCLUDED.xp
            RETURNING xp
            """,
            message.guild.id, message.author.id, gained
        )

        old_level = self.level_for_xp(new_xp - gained, s)
        new_level = self.level_for_xp(new_xp, s)

        if (new_level > old_level):
            rows = await self.bot.pool.fetch(
                "SELECT role_id FROM level_rewards WHERE guild_id = $1 AND level > $2 AND level <= $3",
                gid, old_level, new_level
            )
            roles = [r for row in rows if (r := message.guild.get_role(row["role_id"]))]
            if roles:
                try:
                    await member.add_roles(*roles, reason=f"Reached level {new_level}")
                except discord.Forbidden:
                    pass

            await message.channel.send(f"{message.author.mention} reached level {new_level}")


    @app_commands.command(name="level", description="Show your level and XP")
    @app_commands.describe(member="Whose level to show (default: you)")
    @app_commands.guild_only()
    async def level(self, interaction: discord.Interaction, member: discord.Member | None = None):
        member = member or interaction.user
        gid = interaction.guild_id

        if not await self.bot.settings.module_active(gid, "levels"):
            await interaction.response.send_message(
                "Leveling is disabled on this server.", ephemeral=True
            )
            return

        s = await self.bot.settings.get("level_settings", gid)
        xp = await self.bot.pool.fetchval(
            "SELECT xp FROM member_xp WHERE guild_id = $1 AND user_id = $2",
            gid, member.id
        ) or 0

        cur_xp, level, xp_to_next_level = self.level_progress(xp, s)

        await interaction.response.send_message(
            f"{member.mention} is level {level} with {cur_xp} XP. They are missing {xp_to_next_level} XP to level up.",
            allowed_mentions=None
        )

async def setup(bot: commands.Bot):
    await bot.add_cog(Levels(bot))
