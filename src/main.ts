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
	begChapter: string,
	begVerse?: string,
	endChapter?: string,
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
							// Keeps track of whether the tab has been handled or not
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
		// Allows chapter ranges (3-4) or verse ranges (3:16-18), but not both at once (3:16-4:2)
		const referenceRegex = new RegExp(`(${matchBook})\\.? (\\d+)(?:-(\\d+)|:(\\d+)(?:-(\\d+))?)?\\s?(${matchTranslation})?$`);
		const match = line.match(referenceRegex);
		if (!match) return null; // Return null if no match

		// Return
		return {
			raw: match[0],
			book: match[1],
			begChapter: match[2],
			endChapter: match[3],
			begVerse: match[4],
			endVerse: match[5],
			translation: match[6]
		};
	}

	// What happens when a user presses TAB
	private handleTab(view: EditorView): boolean {
		// Doesn't replace anything if there is text selected
		const { ranges, main } = view.state.selection;
		if (ranges.length > 1 || !main.empty) return false;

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
	private generateLink (ref: verseReference): string {
		// Gets the provider link format
		const defaultLinkFormat = (PROVIDERS[this.settings.defaultProvider] ?? PROVIDERS.bibleGateway).link;
		const defaultTranslation = this.settings.defaultVersion;

		// Defines how the values are inputed
		const values: Record<string, string> = {
			// Get book data
			book: ref.book.replaceAll(' ', '%20'),
			book_lc: ref.book.replaceAll(' ', '%20').toLowerCase(),
			book_abbr: BOOKS.find((book) => book.name === ref.book || book.abbr === ref.book || book.USFM === ref.book)?.abbr ?? ref.book,
			book_usfm: BOOKS.find((book) => book.name === ref.book || book.abbr === ref.book || book.USFM === ref.book)?.USFM ?? ref.book,
			// Get chapter data
			beg_chapter: ref.begChapter,
			end_chapter: ref.endChapter ?? '',
			chapters: ref.endChapter ? `${ref.begChapter}-${ref.endChapter}` : ref.begChapter ?? '',
			// Get verse data
			beg_verse: ref.begVerse ?? '',
			end_verse: ref.endVerse ?? '',
			verses: ref.endVerse ? `${ref.begVerse}-${ref.endVerse}` : ref.begVerse ?? '',
			// Get version data
			version: (ref.translation ?? defaultTranslation) || "ESV",
			version_num: VERSIONS.find((version) => version.abbr === ref.translation)?.youVersionId ?? VERSIONS.find((version) => version.abbr === defaultTranslation)?.youVersionId ?? "59",
			version_lc: ((ref.translation ?? defaultTranslation) || "ESV").toLowerCase()
		};

		// Returns the actual link
		return "https://" + defaultLinkFormat
			// Keeps [optional] parts only if their value isn't empty
			.replace(/\[([^\]<]*)<(\w+)>\]/g, (whole: string, separator: string, name: string) => values[name] ? separator + values[name] : '')
			// Fills in the remaining <values>
			.replace(/<(\w+)>/g, (whole: string, name: string) => values[name] ?? whole);
	}
}