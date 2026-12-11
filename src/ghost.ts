import { StateEffect, StateField } from '@codemirror/state';
import { Decoration, DecorationSet, EditorView, WidgetType } from '@codemirror/view';

/** The hint element drawn after the cursor. It is never part of the note's text. */
class GhostWidget extends WidgetType {
	constructor(readonly text: string) {
		super();
	}

	// Lets CodeMirror reuse the element when the text hasn't changed
	eq(other: GhostWidget): boolean {
		return other.text === this.text;
	}

	toDOM(view: EditorView): HTMLElement {
		const hint = view.dom.ownerDocument.createElement('span');
		hint.className = 'biblelink-hint';
		hint.textContent = this.text;
		hint.setAttribute('aria-hidden', 'true');
		return hint;
	}
}

/** The message that tells the editor to show a ghost suggestion */
const setGhost = StateEffect.define<{ pos: number, text: string }>();

/** Remembers the current ghost suggestion. Must be registered as an editor extension. */
export const ghostField = StateField.define<DecorationSet>({
	create: () => Decoration.none,
	update(ghost, transaction) {
		// Shows a new suggestion if one was requested
		for (const effect of transaction.effects) {
			if (effect.is(setGhost)) {
				const widget = new GhostWidget(effect.value.text);
				return Decoration.set([
					Decoration.widget({ widget, side: 1 }).range(effect.value.pos),
				]);
			}
		}
		// Typing or moving the cursor hides the old suggestion
		return transaction.docChanged || transaction.selection ? Decoration.none : ghost;
	},
	provide: (field) => EditorView.decorations.from(field),
});

/** Shows a ghost suggestion at the cursor */
export function showGhost(view: EditorView, text: string): void {
	view.dispatch({
		effects: setGhost.of({ pos: view.state.selection.main.head, text }),
	});
}
