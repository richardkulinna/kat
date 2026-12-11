"""Extend the pinned host's source-checked Windows account bridge."""

def apply(source):
    target = source / "Kulinna.Toolkit.Host" / "SuiteWindow.cs"
    text = target.read_text(encoding="utf-8")
    old = 'view.CoreWebView2.PostWebMessageAsJson(AccountVault.Reply(Field("requestId"), Field("action"), Field("envelope")));'
    new = '''string action = Field("action");
						view.CoreWebView2.PostWebMessageAsJson(PairedAccountVault.Handles(action)
							? PairedAccountVault.Reply(Field("requestId"), action, Field("envelope"))
							: AccountVault.Reply(Field("requestId"), action, Field("envelope")));'''
    if text.count(old) != 1:
        raise ValueError("The pinned Windows account bridge changed.")
    target.write_text(text.replace(old, new), encoding="utf-8", newline="\n")
