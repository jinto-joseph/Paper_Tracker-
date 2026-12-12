# 🔒 Protected Application Vault

This repository hosts a **client-side encrypted** static web application (`AES-256-GCM` + `PBKDF2-HMAC-SHA256`, 600,000 iterations).

- All application files and source code are encrypted inside `vault.enc.json` before being committed.
- Unencrypted source files live only in the git-ignored `private/` directory on the owner's local machine.
- Access to the hosted site and its contents requires the vault password.

## Updating the Encrypted Vault (Owner Only)

1. Edit `private/paper_tracker.html` locally.
2. Re-encrypt into `vault.enc.json`:
   ```bash
   VAULT_PASS="your-password" node encrypt.mjs
   ```
3. Commit and push `vault.enc.json`.
