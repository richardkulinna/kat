"""Sign the Toolkit's Windows programs with an existing publisher identity."""

import os
from pathlib import Path
import re
import subprocess


def signing_arguments(parser):
    parser.add_argument("--signtool", default=os.environ.get("KULINNA_SIGNTOOL", "signtool.exe"))
    parser.add_argument("--signing-dlib", type=Path, default=os.environ.get("KULINNA_SIGNING_DLIB"))
    parser.add_argument("--signing-metadata", type=Path, default=os.environ.get("KULINNA_SIGNING_METADATA"))
    parser.add_argument("--signing-thumbprint", default=os.environ.get("KULINNA_SIGNING_THUMBPRINT"))
    parser.add_argument("--signing-machine-store", action="store_true", default=os.environ.get("KULINNA_SIGNING_MACHINE_STORE") == "1")
    parser.add_argument("--signing-timestamp-url", default=os.environ.get("KULINNA_SIGNING_TIMESTAMP_URL"))
    parser.add_argument("--require-signature", action="store_true", default=os.environ.get("KULINNA_REQUIRE_SIGNATURE") == "1")


def configured_signer(args, parser):
    cloud = args.signing_dlib is not None or args.signing_metadata is not None
    thumbprint = re.sub(r"\s+", "", args.signing_thumbprint or "")
    if cloud and (not args.signing_dlib or not args.signing_metadata or thumbprint):
        parser.error("Provide both Artifact Signing client paths or a certificate thumbprint.")
    if args.signing_machine_store and not thumbprint:
        parser.error("A machine certificate store requires --signing-thumbprint.")
    if not cloud and not thumbprint:
        if args.require_signature or args.signing_timestamp_url:
            parser.error("A publisher signing profile or certificate is required for this build.")
        return None
    if cloud:
        for path in (args.signing_dlib, args.signing_metadata):
            if not path.is_file():
                parser.error(f"An Artifact Signing client file is missing: {path}")
        identity = ["/dlib", str(args.signing_dlib.resolve()), "/dmdf", str(args.signing_metadata.resolve())]
        default_timestamp = "https://timestamp.acs.microsoft.com"
    else:
        if not re.fullmatch(r"[a-fA-F0-9]{40}", thumbprint):
            parser.error("A Windows release certificate thumbprint must contain 40 hexadecimal digits.")
        identity = ["/sha1", thumbprint.upper()]
        if args.signing_machine_store:
            identity.append("/sm")
        default_timestamp = "https://timestamp.digicert.com"
    timestamp = args.signing_timestamp_url or default_timestamp
    if not timestamp.startswith("https://"):
        parser.error("The timestamp service must use HTTPS.")
    return AuthenticodeSigner(args.signtool, identity, timestamp)


class AuthenticodeSigner:
    def __init__(self, tool, identity, timestamp):
        self.tool = tool
        self.identity = identity
        self.timestamp = timestamp

    def sign(self, *files):
        paths = [str(file.resolve()) for file in files]
        subprocess.run(
            [self.tool, "sign", "/fd", "SHA256", "/tr", self.timestamp, "/td", "SHA256", *self.identity, *paths],
            check=True, timeout=180,
        )
        subprocess.run([self.tool, "verify", "/pa", "/all", "/tw", *paths], check=True, timeout=120)
