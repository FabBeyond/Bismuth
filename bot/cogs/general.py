import logging
from sys import exec_prefix

import discord
from discord import Interaction, app_commands
from discord.ext import commands

log = logging.getLogger("bismuth")

PAGE_SIZE = 20

class PrevButton(discord.ui.Button):
    def __init__(self, disabled, row=4):
        super().__init__(label="⮜", style=discord.ButtonStyle.secondary, row=row, disabled=disabled)

    async def callback(self, interaction: Interaction):
        view = self.view
        view.page -= 1
        view.populate()
        await interaction.response.edit_message(embed=view.embed(), view=view)
class NextButton(discord.ui.Button):
    def __init__(self, disabled, row=4):
        super().__init__(label="⮞", style=discord.ButtonStyle.secondary, row=row, disabled=disabled)

    async def callback(self, interaction: Interaction):
        view = self.view
        view.page += 1
        view.populate()
        await interaction.response.edit_message(embed=view.embed(), view=view)

class ReloadCogButton(discord.ui.Button):
    def __init__(self, cog_name, row, bot):
        super().__init__(label=cog_name, style=discord.ButtonStyle.primary, row=row)
        self.cog_name = cog_name
        self.bot = bot

    async def callback(self, interaction: Interaction):
        try:
            await self.bot.reload_extension(self.cog_name)
            action = "Reloaded"
        except commands.ExtensionError as e:
            log.exception(f"Reload of {self.cog_name} failed")
            await interaction.response.send_message(f"Failed: '{e}'")
            return

        await interaction.response.send_message(f"{action} '{self.cog_name}'")

class CogReloadPaginator(discord.ui.View):
    def __init__(self, cogs, bot):
        super().__init__(timeout=120)
        self.cogs = cogs
        self.page = 0
        self.total_pages = max(1, -(-len(cogs)) // PAGE_SIZE)
        self.bot = bot
        self.populate()

    def populate(self):
        self.clear_items()
        start = self.page * PAGE_SIZE
        for i, cog in enumerate(self.cogs):
            self.add_item(ReloadCogButton(cog, i // 5, self.bot))
        self.add_item(PrevButton(disabled=self.page == 0))
        self.add_item(NextButton(disabled=self.page >= self.total_pages - 1))

class General(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    @commands.command()
    @commands.is_owner()
    async def reload(self, ctx: commands.Context, name: str | None = None):
        extensions = [ext for ext in self.bot.extensions]
        if name is not None and name in extensions:
            await ctx.channel.send(view=CogReloadPaginator(extensions, self.bot))
        else:
            try:
                await self.bot.load_extension(f"cogs.{name}")
            except commands.ExtensionError as e:
                log.exception(f"Reload of cogs.{name}a failed")
                await ctx.reply(f"Failed: '{e}'")


async def setup(bot: commands.Bot):
    await bot.add_cog(General(bot))
