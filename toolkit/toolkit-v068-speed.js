// ProseMirror documents are immutable. Tab switches and selection transactions
// reuse the same node, while every content edit invalidates these metrics.
const toolkitWriterMetrics = new WeakMap();
function toolkitWriterRefreshMetrics(current) {
  const {editor} = current;
  const doc = editor.state.doc;
  let metrics = toolkitWriterMetrics.get(current);
  if (metrics?.doc !== doc) {
    metrics = {doc, words:nye(editor.getText()), headings:lI(editor)};
    toolkitWriterMetrics.set(current, metrics);
  }
  current.words = metrics.words;
  current.headings = metrics.headings;
}
