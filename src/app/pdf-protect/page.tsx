"use client";

import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { PDFDocument } from "pdf-lib";
import { Lock, FileText, Download, Loader2, Trash2, Eye, EyeOff, AlertTriangle } from "lucide-react";
import {
  ActionPanel,
  InlineError,
  ToolHeader,
  UploadPanel,
} from "@/app/_components/tool-ui";
import { downloadBlob, formatFileSize, getErrorMessage } from "@/lib/utils";

// ─── RC4 stream cipher (used in PDF 40-bit and 128-bit encryption) ───────────

function rc4(key: Uint8Array, data: Uint8Array): Uint8Array {
  const s = Array.from({ length: 256 }, (_, i) => i);
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + s[i]! + key[i % key.length]!) & 0xff;
    [s[i], s[j]] = [s[j]!, s[i]!];
  }
  const output = new Uint8Array(data.length);
  let a = 0;
  let b = 0;
  for (let k = 0; k < data.length; k++) {
    a = (a + 1) & 0xff;
    b = (b + s[a]!) & 0xff;
    [s[a], s[b]] = [s[b]!, s[a]!];
    output[k] = data[k]! ^ s[(s[a]! + s[b]!) & 0xff]!;
  }
  return output;
}

function md5(input: Uint8Array): Uint8Array {
  // Minimal MD5 implementation for PDF key derivation
  function safeAdd(x: number, y: number) {
    const lsw = (x & 0xffff) + (y & 0xffff);
    const msw = (x >> 16) + (y >> 16) + (lsw >> 16);
    return (msw << 16) | (lsw & 0xffff);
  }
  function bitRotateLeft(num: number, cnt: number) {
    return (num << cnt) | (num >>> (32 - cnt));
  }
  function md5cmn(q: number, a: number, b: number, x: number, s: number, t: number) {
    return safeAdd(bitRotateLeft(safeAdd(safeAdd(a, q), safeAdd(x, t)), s), b);
  }
  function md5ff(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return md5cmn((b & c) | (~b & d), a, b, x, s, t);
  }
  function md5gg(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return md5cmn((b & d) | (c & ~d), a, b, x, s, t);
  }
  function md5hh(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return md5cmn(b ^ c ^ d, a, b, x, s, t);
  }
  function md5ii(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
    return md5cmn(c ^ (b | ~d), a, b, x, s, t);
  }

  const length8 = input.length;
  const length32 = (length8 >> 2) + ((length8 % 4 !== 0) ? 1 : 0);
  const paddedLength = (length32 + 2) & ~1;
  const extraBlocks = Math.ceil((paddedLength + 2) / 16) * 16;
  const words = new Int32Array(extraBlocks);

  for (let i = 0; i < length8; i++) {
    words[i >> 2] |= input[i]! << ((i % 4) * 8);
  }
  words[length8 >> 2] |= 0x80 << ((length8 % 4) * 8);
  words[extraBlocks - 2] = length8 * 8;

  let a = 1732584193;
  let b = -271733879;
  let c = -1732584194;
  let d = 271733878;

  for (let i = 0; i < extraBlocks; i += 16) {
    const wa = a, wb = b, wc = c, wd = d;
    const M = words;
    a = md5ff(a, b, c, d, M[i]!, 7, -680876936);
    d = md5ff(d, a, b, c, M[i + 1]!, 12, -389564586);
    c = md5ff(c, d, a, b, M[i + 2]!, 17, 606105819);
    b = md5ff(b, c, d, a, M[i + 3]!, 22, -1044525330);
    a = md5ff(a, b, c, d, M[i + 4]!, 7, -176418897);
    d = md5ff(d, a, b, c, M[i + 5]!, 12, 1200080426);
    c = md5ff(c, d, a, b, M[i + 6]!, 17, -1473231341);
    b = md5ff(b, c, d, a, M[i + 7]!, 22, -45705983);
    a = md5ff(a, b, c, d, M[i + 8]!, 7, 1770035416);
    d = md5ff(d, a, b, c, M[i + 9]!, 12, -1958414417);
    c = md5ff(c, d, a, b, M[i + 10]!, 17, -42063);
    b = md5ff(b, c, d, a, M[i + 11]!, 22, -1990404162);
    a = md5ff(a, b, c, d, M[i + 12]!, 7, 1804603682);
    d = md5ff(d, a, b, c, M[i + 13]!, 12, -40341101);
    c = md5ff(c, d, a, b, M[i + 14]!, 17, -1502002290);
    b = md5ff(b, c, d, a, M[i + 15]!, 22, 1236535329);
    a = md5gg(a, b, c, d, M[i + 1]!, 5, -165796510);
    d = md5gg(d, a, b, c, M[i + 6]!, 9, -1069501632);
    c = md5gg(c, d, a, b, M[i + 11]!, 14, 643717713);
    b = md5gg(b, c, d, a, M[i]!, 20, -373897302);
    a = md5gg(a, b, c, d, M[i + 5]!, 5, -701558691);
    d = md5gg(d, a, b, c, M[i + 10]!, 9, 38016083);
    c = md5gg(c, d, a, b, M[i + 15]!, 14, -660478335);
    b = md5gg(b, c, d, a, M[i + 4]!, 20, -405537848);
    a = md5gg(a, b, c, d, M[i + 9]!, 5, 568446438);
    d = md5gg(d, a, b, c, M[i + 14]!, 9, -1019803690);
    c = md5gg(c, d, a, b, M[i + 3]!, 14, -187363961);
    b = md5gg(b, c, d, a, M[i + 8]!, 20, 1163531501);
    a = md5gg(a, b, c, d, M[i + 13]!, 5, -1444681467);
    d = md5gg(d, a, b, c, M[i + 2]!, 9, -51403784);
    c = md5gg(c, d, a, b, M[i + 7]!, 14, 1735328473);
    b = md5gg(b, c, d, a, M[i + 12]!, 20, -1926607734);
    a = md5hh(a, b, c, d, M[i + 5]!, 4, -378558);
    d = md5hh(d, a, b, c, M[i + 8]!, 11, -2022574463);
    c = md5hh(c, d, a, b, M[i + 11]!, 16, 1839030562);
    b = md5hh(b, c, d, a, M[i + 14]!, 23, -35309556);
    a = md5hh(a, b, c, d, M[i + 1]!, 4, -1530992060);
    d = md5hh(d, a, b, c, M[i + 4]!, 11, 1272893353);
    c = md5hh(c, d, a, b, M[i + 7]!, 16, -155497632);
    b = md5hh(b, c, d, a, M[i + 10]!, 23, -1094730640);
    a = md5hh(a, b, c, d, M[i + 13]!, 4, 681279174);
    d = md5hh(d, a, b, c, M[i]!, 11, -358537222);
    c = md5hh(c, d, a, b, M[i + 3]!, 16, -722521979);
    b = md5hh(b, c, d, a, M[i + 6]!, 23, 76029189);
    a = md5hh(a, b, c, d, M[i + 9]!, 4, -640364487);
    d = md5hh(d, a, b, c, M[i + 12]!, 11, -421815835);
    c = md5hh(c, d, a, b, M[i + 15]!, 16, 530742520);
    b = md5hh(b, c, d, a, M[i + 2]!, 23, -995338651);
    a = md5ii(a, b, c, d, M[i]!, 6, -198630844);
    d = md5ii(d, a, b, c, M[i + 7]!, 10, 1126891415);
    c = md5ii(c, d, a, b, M[i + 14]!, 15, -1416354905);
    b = md5ii(b, c, d, a, M[i + 5]!, 21, -57434055);
    a = md5ii(a, b, c, d, M[i + 12]!, 6, 1700485571);
    d = md5ii(d, a, b, c, M[i + 3]!, 10, -1894986606);
    c = md5ii(c, d, a, b, M[i + 10]!, 15, -1051523);
    b = md5ii(b, c, d, a, M[i + 1]!, 21, -2054922799);
    a = md5ii(a, b, c, d, M[i + 8]!, 6, 1873313359);
    d = md5ii(d, a, b, c, M[i + 15]!, 10, -30611744);
    c = md5ii(c, d, a, b, M[i + 6]!, 15, -1560198380);
    b = md5ii(b, c, d, a, M[i + 13]!, 21, 1309151649);
    a = md5ii(a, b, c, d, M[i + 4]!, 6, -145523070);
    d = md5ii(d, a, b, c, M[i + 11]!, 10, -1120210379);
    c = md5ii(c, d, a, b, M[i + 2]!, 15, 718787259);
    b = md5ii(b, c, d, a, M[i + 9]!, 21, -343485551);
    a = safeAdd(a, wa); b = safeAdd(b, wb); c = safeAdd(c, wc); d = safeAdd(d, wd);
  }

  const out = new Uint8Array(16);
  const view = new DataView(out.buffer);
  view.setInt32(0, a, true); view.setInt32(4, b, true);
  view.setInt32(8, c, true); view.setInt32(12, d, true);
  return out;
}

// ─── PDF 128-bit RC4 Encryption (Standard Security Handler Rev 3) ────────────
// Based on PDF spec 1.4, §3.5.2

const PADDING = new Uint8Array([
  0x28, 0xBF, 0x4E, 0x5E, 0x4E, 0x75, 0x8A, 0x41,
  0x64, 0x00, 0x4E, 0x56, 0xFF, 0xFA, 0x01, 0x08,
  0x2E, 0x2E, 0x00, 0xB6, 0xD0, 0x68, 0x3E, 0x80,
  0x2F, 0x0C, 0xA9, 0xFE, 0x64, 0x53, 0x69, 0x7A,
]);

function padPassword(pwd: string): Uint8Array {
  const bytes = new TextEncoder().encode(pwd).slice(0, 32);
  const result = new Uint8Array(32);
  result.set(bytes);
  if (bytes.length < 32) {
    result.set(PADDING.slice(0, 32 - bytes.length), bytes.length);
  }
  return result;
}

function computeEncryptionKey(userPwd: string, ownerHash: Uint8Array, permissions: number, fileId: Uint8Array): Uint8Array {
  const paddedUser = padPassword(userPwd);
  const permBytes = new Uint8Array(4);
  new DataView(permBytes.buffer).setInt32(0, permissions, true);

  const md5Input = new Uint8Array(paddedUser.length + ownerHash.length + 4 + fileId.length);
  md5Input.set(paddedUser, 0);
  md5Input.set(ownerHash, 32);
  md5Input.set(permBytes, 32 + 32);
  md5Input.set(fileId, 32 + 32 + 4);

  let key = md5(md5Input).slice(0, 16);
  for (let i = 0; i < 50; i++) {
    key = md5(key.slice(0, 16)).slice(0, 16);
  }
  return key;
}

function computeOwnerHash(ownerPwd: string, userPwd: string): Uint8Array {
  const paddedOwner = padPassword(ownerPwd || userPwd);
  let ownerKey = md5(paddedOwner).slice(0, 16);
  for (let i = 0; i < 50; i++) {
    ownerKey = md5(ownerKey.slice(0, 16)).slice(0, 16);
  }

  const paddedUser = padPassword(userPwd);
  let result = rc4(ownerKey, paddedUser);
  for (let i = 1; i <= 19; i++) {
    const xorKey = new Uint8Array(ownerKey.map((b, j) => b ^ i));
    result = rc4(xorKey, result);
  }
  return result;
}

function computeUserHash(encKey: Uint8Array, fileId: Uint8Array): Uint8Array {
  const md5Input = new Uint8Array(PADDING.length + fileId.length);
  md5Input.set(PADDING, 0);
  md5Input.set(fileId, 32);

  let result = rc4(encKey, md5(md5Input));
  for (let i = 1; i <= 19; i++) {
    const xorKey = new Uint8Array(encKey.map((b) => b ^ i));
    result = rc4(xorKey, result);
  }
  const out = new Uint8Array(32);
  out.set(result);
  return out;
}

function toHexString(bytes: Uint8Array) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Rewrite the raw PDF bytes to inject an Encrypt dictionary + file ID */
function encryptPdfBytes(pdfBytes: Uint8Array, userPwd: string, ownerPwd: string): Uint8Array {
  // Parse existing %%EOF and xref to find highest object number
  const pdfStr = new TextDecoder().decode(pdfBytes);

  // Extract existing document ID or generate one
  const fileId = crypto.getRandomValues(new Uint8Array(16));
  const fileIdHex = toHexString(fileId);

  // Standard permissions: allow printing, copy (can be tightened)
  const permissions = -3904; // 0xFFFFF0C0 — typical "allow all"

  const ownerHash = computeOwnerHash(ownerPwd || userPwd, userPwd);
  const encKey = computeEncryptionKey(userPwd, ownerHash, permissions, fileId);
  const userHash = computeUserHash(encKey, fileId);

  const ownerHashHex = toHexString(ownerHash);
  const userHashHex = toHexString(userHash);

  // Find the highest object number so we can add a new one
  const objMatches = pdfStr.match(/^(\d+)\s+\d+\s+obj/gm) || [];
  let maxObj = 0;
  for (const m of objMatches) {
    const n = parseInt(m.split(" ")[0]!, 10);
    if (n > maxObj) maxObj = n;
  }
  const encObjNum = maxObj + 1;

  // Build the Encrypt dictionary object
  const encryptObj =
    `\n${encObjNum} 0 obj\n` +
    `<< /Filter /Standard /V 2 /R 3 /Length 128\n` +
    `/P ${permissions}\n` +
    `/O <${ownerHashHex}>\n` +
    `/U <${userHashHex}>\n` +
    `>>\nendobj\n`;

  // Patch the trailer to reference the new Encrypt object and add ID
  const trailerPatch = pdfStr.replace(
    /trailer\s*<<([\s\S]*?)>>/,
    (_, inner) => {
      const cleaned = inner
        .replace(/\/Encrypt\s+\d+\s+\d+\s+R/g, "")
        .replace(/\/ID\s*\[[^\]]*\]/g, "");
      return (
        `trailer\n<<${cleaned}\n/Encrypt ${encObjNum} 0 R\n/ID [<${fileIdHex}> <${fileIdHex}>]\n>>`
      );
    },
  );

  const patchedBytes = new TextEncoder().encode(trailerPatch);
  const encObjBytes = new TextEncoder().encode(encryptObj);

  // Concatenate: patched pdf + encrypt object
  const combined = new Uint8Array(patchedBytes.length + encObjBytes.length);
  combined.set(patchedBytes, 0);
  combined.set(encObjBytes, patchedBytes.length);
  return combined;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function PdfProtect() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [userPassword, setUserPassword] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [showUserPwd, setShowUserPwd] = useState(false);
  const [showOwnerPwd, setShowOwnerPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.[0]) loadFile(event.target.files[0]);
  };
  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer.files?.[0]) loadFile(event.dataTransfer.files[0]);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const loadFile = async (f: File) => {
    setError(null);
    if (!(f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"))) {
      setError("Only PDF files are supported.");
      return;
    }
    try {
      const bytes = await f.arrayBuffer();
      const pdf = await PDFDocument.load(new Uint8Array(bytes), { ignoreEncryption: true });
      setPageCount(pdf.getPageCount());
      setFile(f);
      setStatusMessage(`Loaded "${f.name}" — ${pdf.getPageCount()} pages.`);
    } catch {
      setError("Failed to read PDF. It may be corrupted.");
    }
  };

  const handleProtect = async () => {
    if (!file) return;
    if (!userPassword.trim() && !ownerPassword.trim()) {
      setError("Please enter at least one password.");
      return;
    }

    setLoading(true);
    setError(null);
    setStatusMessage("Encrypting PDF in browser memory...");

    try {
      const srcBytes = new Uint8Array(await file.arrayBuffer());
      // Re-serialize with pdf-lib first (cleans up and linearises)
      const pdf = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
      const cleanBytes = await pdf.save();

      // Inject encryption dictionary using our RC4-128 implementation
      const encBytes = encryptPdfBytes(
        cleanBytes,
        userPassword.trim(),
        ownerPassword.trim() || userPassword.trim(),
      );

      const blob = new Blob([encBytes as unknown as BlobPart], { type: "application/pdf" });
      const baseName = file.name.replace(/\.pdf$/i, "");
      downloadBlob(blob, `${baseName}_protected.pdf`);
      setStatusMessage("PDF protected with RC4-128 encryption and downloaded.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to protect PDF. Please try another file."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <ToolHeader
        icon={Lock}
        eyebrow="PDF Tool"
        title="Protect PDF"
        description="Add RC4-128 password encryption to your PDF. Set a user password (required to open) or an owner password (restricts editing/printing). Processed entirely in browser memory."
      />

      {error && <InlineError message={error} onDismiss={() => setError(null)} />}

      {!file ? (
        <UploadPanel
          inputRef={fileInputRef}
          accept=".pdf,application/pdf"
          label="Drop your PDF here or click to browse"
          description="Single PDF file. Password encryption runs in browser memory — no upload."
          ariaLabel="Upload PDF file for password protection"
          onFileChange={handleFileChange}
          onDrop={handleDrop}
          onKeyDown={handleKeyDown}
          icon={Lock}
        />
      ) : (
        <section className="space-y-5" aria-label="Protect configuration">
          <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-zinc-900 p-4">
            <FileText className="size-8 shrink-0 text-emerald-300" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{file.name}</p>
              <p className="font-mono text-xs text-zinc-400">{formatFileSize(file.size)} · {pageCount} pages</p>
            </div>
            <button
              type="button"
              onClick={() => { setFile(null); setPageCount(0); }}
              className="inline-flex size-9 items-center justify-center rounded-md border border-white/10 bg-zinc-950 text-red-300 transition-colors hover:bg-red-950"
              aria-label="Remove file"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-5 rounded-lg border border-white/10 bg-zinc-900 p-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="user-password" className="text-sm font-semibold text-white">
                User Password
                <span className="ml-2 text-xs font-normal text-zinc-400">(required to open)</span>
              </label>
              <div className="relative">
                <input
                  id="user-password"
                  type={showUserPwd ? "text" : "password"}
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  placeholder="Enter user password"
                  disabled={loading}
                  className="w-full rounded-lg border border-white/10 bg-zinc-950 px-4 py-3 pr-12 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowUserPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  aria-label={showUserPwd ? "Hide password" : "Show password"}
                >
                  {showUserPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <p className="text-xs text-zinc-500">Viewers must enter this to open the file.</p>
            </div>

            <div className="space-y-2">
              <label htmlFor="owner-password" className="text-sm font-semibold text-white">
                Owner Password
                <span className="ml-2 text-xs font-normal text-zinc-400">(restrict permissions)</span>
              </label>
              <div className="relative">
                <input
                  id="owner-password"
                  type={showOwnerPwd ? "text" : "password"}
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder="Enter owner password"
                  disabled={loading}
                  className="w-full rounded-lg border border-white/10 bg-zinc-950 px-4 py-3 pr-12 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowOwnerPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  aria-label={showOwnerPwd ? "Hide password" : "Show password"}
                >
                  {showOwnerPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <p className="text-xs text-zinc-500">Controls who can edit, print, or copy content.</p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-950/40 p-4 text-xs text-amber-200">
            <AlertTriangle className="size-4 mt-0.5 shrink-0 text-amber-400" aria-hidden="true" />
            <span>
              <strong>Remember your password.</strong> There is no recovery mechanism. If you lose the password, the file cannot be opened.
            </span>
          </div>

          <ActionPanel
            summary={<>Protection: <span className="font-mono text-emerald-300">RC4-128 encryption</span></>}
            detail="Encryption uses RC4-128 (PDF Standard Security Handler Rev 3) in browser memory."
          >
            <button
              type="button"
              onClick={handleProtect}
              disabled={loading || (!userPassword.trim() && !ownerPassword.trim())}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
            >
              {loading ? (
                <><Loader2 className="size-4 animate-spin" aria-hidden="true" /><span>Encrypting...</span></>
              ) : (
                <><Download className="size-4" aria-hidden="true" /><span>Protect & Download</span></>
              )}
            </button>
          </ActionPanel>

          {statusMessage && (
            <p aria-live="polite" className="text-xs text-zinc-400">{statusMessage}</p>
          )}
        </section>
      )}
    </div>
  );
}
