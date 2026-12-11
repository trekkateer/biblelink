import { Plugin } from 'obsidian';
import { EditorView, keymap } from "@codemirror/view";
import { Prec } from "@codemirror/state";
import {
	PROVIDERS, // The Bible verse providers
	DEFAULT_SETTINGS,
	BibleLinkSettings as BibleLinkSettings,
	BibleLinkSettingsTab,
} from './settings';
import { ghostField, showGhost } from './ghost';

// Import books and translations of the Bible for RegEx matching
import BOOKS from './books.json';
import VERSIONS from './versions.json';

// Declares a verse interface
interface verseReference {
	raw: string;
	book: string,
	chapter: string,
	begVerse?: string,
	endVerse?: string,
	translation?: string
}

/**
 * The plugin's entry point. Obsidian creates one instance of this class
 * when the plugin is enabled and calls {@link BibleLink.onload}.
 */
export default class BibleLink extends Plugin {
	// Gets the settings
	settings!: BibleLinkSettings;
	async loadSettings(): Promise<void> {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			(await this.loadData()) as Partial<BibleLinkSettings>,
		);
	}
	// Saves settings
	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}

	// When the extension first loads
	async onload(): Promise<void> {
		// Loads the settings
		await this.loadSettings();
		this.addSettingTab(new BibleLinkSettingsTab(this.app, this));

		// Lets the editor draw ghost suggestions
		this.registerEditorExtension(ghostField);

		// Detects if the user typed something or moved the cursor,
		// and runs the line matching function if they did
		this.registerEditorExtension(
			EditorView.updateListener.of((update) => {
				if (!update.docChanged && !update.selectionSet) return;
				// Ignores editors the user isn't in, and highlighted text
				if (!update.view.hasFocus || !update.state.selection.main.empty) return;

				// Matches the line so you know if a ghost suggestion should appear
				let match: verseReference | null;
				if ((match = this.matchLine())) {
					showGhost(update.view, "⇥ " + this.generateLink(match));
				}
			})
		);

		// If the user is pressing TAB, replace the verse with a link
		this.registerEditorExtension(
			Prec.highest(
				keymap.of([
					{
						key: "Tab",
						run: (view) => {
							// your logic here
							const handled = this.handleTab(view);
							return handled; // true = consume (no indent), false = let Obsidian handle it
						},
					},
					{
						key: "Shift-Tab",
						run: (view) => false,
					},
				])
			)
		);
	}

	// Matches a verse reference pattern to a line
	private matchLine (): verseReference | null {
		// Gets the line that the cursor is currently on
		const editor = this.app.workspace.activeEditor?.editor;
		if (!editor) return null; // Return null if there is no line to match
		const cursor = editor.getCursor();
		const line = editor.getLine(cursor.line).slice(0, cursor.ch);

		// Gets the bible books ready
		const bookNames = BOOKS.map(book => book.name);
		const bookAbbrs = BOOKS.map(book => book.abbr);
		const bookUSFM = BOOKS.map(book => book.USFM);
		const matchBook = bookNames.concat(bookAbbrs, bookUSFM).join('|');

		// GEts the bible Versions ready
		const translationAbbrs = VERSIONS.map(version => version.abbr);
		const matchTranslation = translationAbbrs.join('|');

		// Matches the reference with RegEx
		const referenceRegex = new RegExp(`(${matchBook})\\.? (\\d+):?(\\d+)?-?(\\d+)?\\s?(${matchTranslation})?$`);
		const match = line.match(referenceRegex);
		if (!match) return null; // Return null if no match

		// Return 
		return {
			raw: match[0],
			book: match[1],
			chapter: match[2],
			begVerse: match[3],
			endVerse: match[4],
			translation: match[5]
		};
	}

	// What happens when a user presses TAB
	private handleTab(view: EditorView): boolean {
		// If the line behind matches a Bible verse, replace it
		let match: verseReference | null;
		if ((match = this.matchLine())) {
			// Builds the markdown link to replaces text with
			const markdownLink = `[${match.raw}](${this.generateLink(match)})`;
			
			// Determines what text to replace
			const toCol = view.state.selection.main.head;
			const fromCol = toCol - match.raw.length;

			// Actually replaces the text
			view.dispatch({
				changes: { from: fromCol, to: toCol, insert: markdownLink },
				selection: { anchor: fromCol + markdownLink.length } // Moves the cursor to be after the new link
			});

			// Returns true so Obsidian doesn't write TAB
			return true;
		}
		return false;
	}

	// Gives you a link string for a given verse
	private generateLink (verse: verseReference): string {
		// Gets the provider link format
		const defaultLinkFormat = (PROVIDERS[this.settings.defaultProvider] ?? PROVIDERS.bibleGateway).link;
		const defaultTranslation = this.settings.defaultVersion;

		// Defines how the values are inputed
		const values: Record<string, string> = {
			book: verse.book.replaceAll(' ', '%20'),
			book_lc: verse.book.replaceAll(' ', '%20').toLowerCase(),
			book_abbr: BOOKS.find((bibleBook) => bibleBook.name === verse.book || bibleBook.abbr === verse.book || bibleBook.USFM === verse.book)?.abbr ?? verse.book,
			book_usfm: BOOKS.find((bibleBook) => bibleBook.name === verse.book || bibleBook.abbr === verse.book || bibleBook.USFM === verse.book)?.USFM ?? verse.book,
			chapter: verse.chapter,
			verses: verse.endVerse ? `${verse.begVerse}-${verse.endVerse}` : (verse.begVerse ?? ""),
			version: (verse.translation ?? defaultTranslation) || "ESV",
			version_num: VERSIONS.find((bibleVersion) => bibleVersion.abbr === verse.translation)?.youVersionId ?? "59",
			version_lc: ((verse.translation ?? defaultTranslation) || "ESV").toLowerCase()
		};

		// Returns the actual link
		return "https://" + defaultLinkFormat.replace(/<(\w+)>/g, (whole: string, name: string) => values[name] ?? whole);
	}
}