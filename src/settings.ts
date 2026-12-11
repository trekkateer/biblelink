import { App, PluginSettingTab, Setting } from 'obsidian';
import BibleLink from './main';

/** The settings this plugin saves. */
export interface BibleLinkSettings {
	/** An example text setting. */
	defaultProvider: string;
	defaultVersion: string;
}

/** A list of possible providers and their link formats */
export const PROVIDERS: Record<string, { name: string, link: string}> = {
	youVersion: {name: "YouVersion", link: "bible.com/bible/59/<book_usfm>.<chapter>.<verses>.<version>"},
	bibleGateway: {name: "Bible Gateway", link: "biblegateway.com/passage/?search=<book>%20<chapter>%3A<verses>&version=<version>"},
	blueLetterBible: {name: "Blue Letter Bible", link: "blueletterbible.org/<version>/<book_usfm>/<chapter>/<verses>"},
	logos: {name: "Logos", link: "biblia.com/bible/<version_lc>/<book_lc>/<chapter>/<verses>"}
}

/** The value of each setting until the user changes it. */
export const DEFAULT_SETTINGS: BibleLinkSettings = {
	defaultProvider: 'youVersion',
	defaultVersion: 'NIV'
};

/** The plugin's tab in the Obsidian settings window. */
export class BibleLinkSettingsTab extends PluginSettingTab {
	plugin: BibleLink;

	constructor(app: App, plugin: BibleLink) {
		super(app, plugin);
		this.plugin = plugin;
	}

	/** Builds the tab's content each time the user opens it. */
	display(): void {
		const { containerEl } = this;

		containerEl.empty();

		new Setting(containerEl)
			.setName('Default Provider')
			.setDesc('Verse links will point to this site')
			.addDropdown((dropdown) =>
				dropdown
					.addOptions(
						Object.fromEntries(Object.entries(PROVIDERS).map(([id, p]) => [id, p.name]))
					)
					.setValue(this.plugin.settings.defaultProvider)
					.onChange(async (value) => {
						this.plugin.settings.defaultProvider = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName('Default Translation')
			.setDesc('Your prefered version of the Bible')
			.addText((text) =>
				text
					.setPlaceholder('Version Reference Code')
					.setValue(this.plugin.settings.defaultVersion)
					.onChange(async (value) => {
						this.plugin.settings.defaultVersion = value;
						await this.plugin.saveSettings();
					}),
			);
	}
}
