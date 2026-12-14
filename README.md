# 🔒 Protected Application Vault

This repository hosts a **client-side encrypted** static web application (`AES-256-GCM` + `PBKDF2-HMAC-SHA256`, 1,000,000 iterations) behind a 4-digit combination number lock.

- All application files and source code are encrypted inside `vault.enc.json` before being committed.
- Unencrypted source files live only in the git-ignored `private/` directory on the owner's local machine.
- Access to the hosted site and its contents requires the 4-digit lock combination.

## Changing the 4-Digit Lock Combination (Owner Only)

1. Edit `private/paper_tracker.html` locally if needed.
2. Re-encrypt into `vault.enc.json` with your chosen 4-digit combination:
   ```bash
   VAULT_PASS="2707" node encrypt.mjs
   ```
3. Commit and push `vault.enc.json`.
