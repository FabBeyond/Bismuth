from collections.abc import Sequence

import discord
from discord import app_commands, guild
from discord.ext import commands

from utils.utils import guild_module_active

BOOST_TYPES = {
    discord.MessageType.premium_guild_subscription,
    discord.MessageType.premium_guild_tier_1,
    discord.MessageType.premium_guild_tier_2,
    discord.MessageType.premium_guild_tier_3
}

WATCHED = {"name", "icon", "banner"}

class ActionMessages(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot
        self.module_active = lambda guild_id: guild_module_active(self.bot.pool, guild_id, "actionmessages")

    async def get_action(self, guild_id, action):
        return await self.bot.pool.fetchrow(
            "SELECT * FROM action_messages WHERE guild_id = $1 AND action = $2",
            guild_id, action
        )

    @commands.Cog.listener()
    async def on_member_join(self, member: discord.Member):
        if not await self.module_active(member.guild.id):
            return

        result = await self.get_action(member.guild.id, "join")
        if result is None:
            return

        channel = await member.guild.fetch_channel(result["channel_id"])
        await channel.send(result["message"])

    @commands.Cog.listener()
    async def on_raw_member_remove(self, payload: discord.RawMemberRemoveEvent):
        guild = self.bot.get_guild(payload.guild_id)
        if guild is None:
            return
        if not await self.module_active(guild.id):
            return

        user = payload.user

        result = await self.get_action(guild.id, "leave")
        if result is None:
            return

        channel = await guild.fetch_channel(result["channel_id"])
        await channel.send(result["message"])

    @commands.Cog.listener()
    async def on_message(self, message: discord.Message):
        if message.guild is None or message.type not in BOOST_TYPES:
            return
        if not await self.module_active(message.guild.id):
            return

        booster = message.author

        result = await self.get_action(message.guild.id, "boost")
        if result is None:
            return

        channel = await message.guild.fetch_channel(result["channel_id"])
        await channel.send(result["message"])

    @commands.Cog.listener()
    async def on_guild_emojis_update(self, guild: discord.Guild, before: Sequence[discord.Emoji], after: Sequence[discord.Emoji]):
        if not await self.module_active(guild.id):
            return

        added, removed, renamed = self.get_changes(before, after)

        if added:
            new_result = await self.get_action(guild.id, "new_emoji")
            if new_result is not None:
                channel = await guild.fetch_channel(new_result["channel_id"])
                await channel.send(new_result["message"])

        if renamed:
            update_result = await self.get_action(guild.id, "update_emoji")
            if update_result is not None:
                channel = await guild.fetch_channel(update_result["channel_id"])
                await channel.send(update_result["message"])

        if removed:
            delete_result = await self.get_action(guild.id, "delete_emoji")
            if delete_result is not None:
                channel = await guild.fetch_channel(delete_result["channel_id"])
                await channel.send(delete_result["message"])

    @commands.Cog.listener()
    async def on_guild_stickers_update(self, guild: discord.Guild, before: Sequence[discord.GuildSticker], after: Sequence[discord.GuildSticker]):
        if not await self.module_active(guild.id):
            return

        added, removed, renamed = self.get_changes(before, after)

        if added:
            new_result = await self.get_action(guild.id, "new_sticker")
            if new_result is not None:
                channel = await guild.fetch_channel(new_result["channel_id"])
                await channel.send(new_result["message"])

        if renamed:
            update_result = await self.get_action(guild.id, "update_sticker")
            if update_result is not None:
                channel = await guild.fetch_channel(update_result["channel_id"])
                await channel.send(update_result["message"])

        if removed:
            delete_result = await self.get_action(guild.id, "delete_sticker")
            if delete_result is not None:
                channel = await guild.fetch_channel(delete_result["channel_id"])
                await channel.send(delete_result["message"])

    @commands.Cog.listener()
    async def on_soundboard_sound_create(self, sound: discord.SoundboardSound):
        if not self.module_active(guild.id):
            return

        result = await self.get_action(sound.guild.id, "new_soundboard")
        if result is None:
            return

        channel = await sound.guild.get_channel(result["channel_id"])
        await channel.send(result["message"])

    @commands.Cog.listener()
    async def on_soundboard_sound_delete(self, sound: discord.SoundboardSound):
        if not self.module_active(guild.id):
            return

        result = await self.get_action(sound.guild.id, "delete_soundboard")
        if result is None:
            return

        channel = await sound.guild.get_channel(result["channel_id"])
        await channel.send(result["message"])

    @commands.Cog.listener()
    async def on_soundboard_sound_update(self, before: discord.SoundboardSound, after: discord.SoundboardSound):
        if not self.module_active(guild.id):
            return

        result = await self.get_action(after.guild.id, "update_soundboard")
        if result is None:
            return

        channel = await after.guild.get_channel(result["channel_id"])
        await channel.send(result["message"])

    @commands.Cog.listener()
    async def on_guild_update(self, before: discord.Guild, after: discord.Guild):
        if not self.module_active(after.id):
            return

        changed = self.changed_attr(before, after)

        if changed["name"] is not None:
            result = await self.get_action(after.guild.id, "name_change")
            if result is None:
                return

            channel = await after.guild.get_channel(result["channel_id"])
            await channel.send(result["message"])

        if changed["icon"] is not None:
            result = await self.get_action(after.guild.id, "icon_change")
            if result is None:
                return

            channel = await after.guild.get_channel(result["channel_id"])
            await channel.send(result["message"])

        if changed["banner"] is not None:
            result = await self.get_action(after.guild.id, "banner_change")
            if result is None:
                return

            channel = await after.guild.get_channel(result["channel_id"])
            await channel.send(result["message"])

    def get_changes(self, before: Sequence, after: Sequence):
        old = {e.id: e for e in before}
        new = {e.id: e for e in after}

        added = [new[i] for i in new.keys() - old.keys()]
        removed = [old[i] for i in old.keys() - new.keys()]
        renamed = [(old[i], new[i]) for i in old.keys() & new.keys() if old[i].name != new[i].name]

        return added, removed, renamed

    def changed_attrs(self, before, after, attr=WATCHED):
        return {
            a: (getattr(before, a), getattr(after, a))
            for a in attr
            if getattr(before, a) != getattr(after, a)
        }


async def setup(bot: commands.Bot):
    await bot.add_cog(ActionMessages(bot))
