"""Synchronize the initial WebView style even when the shell pre-filled the same DOM attribute."""
def apply(header, bundle):
    before = '''function toolkitApplyAppIconStyle(style) {
  const changed = document.body.dataset.appIconStyle !== style;'''
    after = '''let toolkitSentNativeStyle81;
function toolkitApplyAppIconStyle(style) {'''
    send = 'if (go && changed) bE({type:"kulinna.app-icon-style", style});'
    if bundle.count(before) != 1 or bundle.count(send) != 1:
        raise ValueError('Unexpected icon preference hook')
    bundle = bundle.replace(before, after).replace(send, '''if (go && toolkitSentNativeStyle81 !== style) {
    bE({type:"kulinna.app-icon-style", style});
    toolkitSentNativeStyle81 = style;
  }''')
    return header, bundle
