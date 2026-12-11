"""Share underline geometry across spelling and correction marks."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def replace_once(source, old, new):
        if source.count(old) != 1:
            raise ValueError(f'Expected one proofing anchor: {old[:120]}')
        return source.replace(old, new, 1)

    previous = (ROOT / 'toolkit-v039-spelling.css').read_text(encoding='utf-8')
    previous_marks = previous.split('.toolkit-spell-review,', 1)[0]
    marks = (ROOT / 'toolkit-v058-proofing-marks.css').read_text(encoding='utf-8')
    header = replace_once(header, previous_marks, marks + '\n')

    bundle = replace_once(bundle, 'function toolkitSpellPlaceField() {', '''let toolkitSpellPlacementFrame = 0;

function toolkitScheduleSpellFieldPlacement() {
  if (!toolkitSpellFocusedField || toolkitSpellPlacementFrame) return;
  toolkitSpellPlacementFrame = requestAnimationFrame(() => {
    toolkitSpellPlacementFrame = 0;
    if (toolkitSpellFocusedField) toolkitSpellPlaceField();
  });
}

function toolkitSpellPlaceField() {''')
    old = '    if (toolkitSpellFocusedField) toolkitSpellPlaceField();'
    # The scroll and resize listeners schedule the same placement once per frame.
    listeners = bundle.index('function toolkitSpellInstall() {')
    before, after = bundle[:listeners], bundle[listeners:]
    if after.count(old) != 2:
        raise ValueError('Proofing scroll and resize hooks changed')
    bundle = before + after.replace(old, '    toolkitScheduleSpellFieldPlacement();')
    return header, bundle
