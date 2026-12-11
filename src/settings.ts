import { App, PluginSettingTab, type SettingDefinitionItem } from 'obsidian';
import BibleLink from './main';

/** The settings this plugin saves. */
export interface BibleLinkSettings {
	/** An example text setting. */
	defaultProvider: string;
	defaultVersion: string;
}

/** A list of possible providers and their link formats */
export const PROVIDERS: Record<string, { name: string, link: string}> = {
	youVersion: {name: "YouVersion", link: "bible.com/bible/<version_num>/<book_usfm>[.<beg_chapter>][.<verses>]"},
	bibleGateway: {name: "Bible Gateway", link: "biblegateway.com/passage/?search=<book>[%20<chapters>][%3A<verses>][&version=<version>]"},
	blueLetterBible: {name: "Blue Letter Bible", link: "blueletterbible.org/<version>/<book_usfm>[/<beg_chapter>][/<verses>]"},
	logos: {name: "Logos", link: "biblia.com/bible/<version_lc>/<book_lc>[/<chapters>][/<verses>]"}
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

	/** Describes the settings. Obsidian renders, searches, and saves them by key. */
	getSettingDefinitions(): SettingDefinitionItem<keyof BibleLinkSettings>[] {
		return [
			{
				name: 'Default provider',
				desc: 'Verse links will point to this site',
				control: {
					type: 'dropdown',
					key: 'defaultProvider',
					options: Object.fromEntries(
						Object.entries(PROVIDERS).map(([id, p]) => [id, p.name]),
					),
				},
			},
			{
				name: 'Default translation',
				desc: 'Your preferred version of the Bible',
				aliases: ['version'],
				control: {
					type: 'text',
					key: 'defaultVersion',
					placeholder: 'Version reference code',
				},
			},
		];
	}
}
