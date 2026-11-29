from collections.abc import Sequence

import discord
from discord.ext import commands

from utils.utils import guild_module_active, render

BOOST_TYPES = {
    discord.MessageType.premium_guild_subscription,
    discord.MessageType.premium_guild_tier_1,
    discord.MessageType.premium_guild_tier_2,
    discord.MessageType.premium_guild_tier_3
}
WATCHED = {"name", "icon", "banner"}
ALLOWED_MENTIONS = discord.AllowedMentions(everyone=False, roles=False, users=True)

class ActionMessages(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot
        self.module_active = lambda guild_id: guild_module_active(self.bot.pool, guild_id, "actionmessages")

    async def get_action(self, guild_id, action):
        return await self.bot.pool.fetchrow(
            "SELECT * FROM action_messages WHERE guild_id = $1 AND action = $2",
            guild_id, action
        )

    async def send_action(self, guild: discord.Guild | None, action: str, values: dict[str, str] | None = None, images = None):
        if guild is None or not await self.module_active(guild.id):
            return

        result = await self.get_action(guild.id, action)
        if result is None:
            return

        template = result["message"]
        images = images or {}

        files = []
        for name, asset in images.items():
            if asset is not None and f"{{{name}}}" in template:
                ext = "gif" if asset.is_animated() else "png"
                files.append(await asset.to_file(filename=f"{name}.{ext}"))

        try:
            channel = guild.get_channel(result["channel_id"]) or await guild.fetch_channel(result["channel_id"])
            text = render(template, {"server_name": guild.name, "member_count": guild.member_count, "description": guild.description, "id": guild.id, "owner_id": guild.owner_id, "boost_level": guild.premium_tier, "vanity_url": guild.vanity_url
                                     **(values or {}), **{n: "" for n in images}})

            await channel.send(text, files=files, allowed_mentions=ALLOWED_MENTIONS)
        except discord.HTTPException:
            pass

    @commands.Cog.listener()
    async def on_member_join(self, member: discord.Member):
        await self.send_action(member.guild, "join", {
            "user_name": member.name,
            "user_mention": member.mention
        })

    @commands.Cog.listener()
    async def on_raw_member_remove(self, payload: discord.RawMemberRemoveEvent):
        await self.send_action(self.bot.get_guild(payload.guild_id), "leave", {
            "user_name": payload.user.name
        })

    @commands.Cog.listener()
    async def on_message(self, message: discord.Message):
        if message.type not in BOOST_TYPES:
            return

        await self.send_action(message.guild, "boost", {
            "user_name": message.author.name,
            "user_mention": message.author.mention
        })

    @commands.Cog.listener()
    async def on_guild_emojis_update(self, guild: discord.Guild, before: Sequence[discord.Emoji], after: Sequence[discord.Emoji]):
        added, removed, renamed = self.get_changes(before, after)

        for emoji in added:
            await self.send_action(guild, "new_emoji", {
                "emoji": str(emoji),
                "emoji_name": emoji.name,
                "emoji_id": str(emoji.id)
            })

        for old_emoji, new_emoji in renamed:
            await self.send_action(guild, "update_emoji", {
                "emoji": str(new_emoji),
                "emoji_name_old": old_emoji.name,
                "emoji_name_new": new_emoji.name,
                "emoji_id": str(new_emoji.id)
            })

        for emoji in removed:
            await self.send_action(guild, "delete_emoji", {
                "emoji_name": emoji.name,
                "emoji_id": str(emoji.id)
            })

    @commands.Cog.listener()
    async def on_guild_stickers_update(self, guild: discord.Guild, before: Sequence[discord.GuildSticker], after: Sequence[discord.GuildSticker]):
        added, removed, renamed = self.get_changes(before, after)

        for sticker in added:
            await self.send_action(guild, "new_sticker", {
                "sticker": sticker.url,
                "sticker_name": sticker.name,
                "sticker_id": str(sticker.id)
            })

        for old_sticker, new_sticker in renamed:
            await self.send_action(guild, "update_sticker", {
                "sticker": new_sticker.url,
                "sticker_name_old": old_sticker.name,
                "sticker_name_new": new_sticker.name,
                "sticker_id": str(new_sticker.id)
            })

        for sticker in removed:
            await self.send_action(guild, "delete_sticker", {
                "sticker_name": sticker.name,
                "sticker_id": str(sticker.id)
            })

    @commands.Cog.listener()
    async def on_soundboard_sound_create(self, sound: discord.SoundboardSound):
        await self.send_action(sound.guild, "new_soundboard", {
            "soundboard_name": sound.name,
            "soundboard_id": str(sound.id)
        })

    @commands.Cog.listener()
    async def on_soundboard_sound_update(self, before: discord.SoundboardSound, after: discord.SoundboardSound):
        if before.name == after.name:
            return

        await self.send_action(after.guild, "update_soundboard", {
            "soundboard_name_old": before.name,
            "soundboard_name_new": after.name,
            "soundboard_id": str(after.id)
        })

    @commands.Cog.listener()
    async def on_soundboard_sound_delete(self, sound: discord.SoundboardSound):
        await self.send_action(sound.guild, "delete_soundboard", {
            "soundboard_name": sound.name,
            "soundboard_id": str(sound.id)
        })

    @commands.Cog.listener()
    async def on_guild_update(self, before: discord.Guild, after: discord.Guild):
        changed = self.changed_attrs(before, after)

        if "name" in changed:
            old_name, new_name = changed["name"]
            await self.send_action(after, "name_change", {
                "name_old": old_name,
                "name_new": new_name
            })

        if "icon" in changed:
            await self.send_action(after, "icon_change", images={"icon_new": after.icon})

        if "banner" in changed:
            await self.send_action(after, "banner_change", images={"banner_new": after.banner})

    def get_changes(self, before: Sequence, after: Sequence):
        old = {e.id: e for e in before}
        new = {e.id: e for e in after}

        added = [new[i] for i in new.keys() - old.keys()]
        removed = [old[i] for i in old.keys() - new.keys()]
        renamed = [(old[i], new[i]) for i in old.keys() & new.keys() if old[i].name != new[i].name]

        return added, removed, renamed

    def changed_attrs(self, before, after, attrs=WATCHED):
        return {
            a: (getattr(before, a), getattr(after, a))
            for a in attrs
            if getattr(before, a) != getattr(after, a)
        }


async def setup(bot: commands.Bot):
    await bot.add_cog(ActionMessages(bot))
