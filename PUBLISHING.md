# Publishing Your Extension

## Extension Name Suggestions

Here are some good name options for your extension:

1. **Code Reactions** ⭐ (Recommended)
   - Simple, clear, and catchy
   - Describes what it does perfectly

2. **Execution Reactions**
   - Clear about when it triggers

3. **Code Celebrations**
   - Positive and fun

4. **Dev Reactions**
   - Short and developer-friendly

5. **Code Vibes**
   - Modern and casual

**My recommendation: "Code Reactions"** - it's clear, professional, and memorable!

---

## Steps to Publish

### Step 1: Install VS Code Extension Manager (vsce)

```bash
npm install -g @vscode/vsce
```

### Step 2: Create a Publisher Account

1. Go to: https://marketplace.visualstudio.com/manage
2. Sign in with your Microsoft/GitHub account
3. Create a new publisher (if you don't have one)
   - Choose a unique publisher ID (e.g., your GitHub username)
   - This will be your namespace

### Step 3: Update package.json

Make sure your `package.json` has:
- ✅ Unique `name` (e.g., `code-reactions`)
- ✅ `publisher` field (your publisher ID)
- ✅ `repository` field (if you have a GitHub repo)
- ✅ `license` field
- ✅ `icon` field (optional but recommended)

### Step 4: Package the Extension

```bash
vsce package
```

This creates a `.vsix` file.

### Step 5: Publish to Marketplace

**Option A: Publish directly (recommended)**
```bash
vsce publish
```

**Option B: Upload manually**
1. Go to: https://marketplace.visualstudio.com/manage
2. Click "New extension"
3. Upload the `.vsix` file

### Step 6: Verify

1. Go to: https://marketplace.visualstudio.com
2. Search for your extension name
3. It should appear within a few minutes!

---

## Important Notes

- **First time publishing**: You'll need a Personal Access Token
  - Get it from: https://dev.azure.com
  - Go to User Settings → Personal Access Tokens
  - Create token with "Marketplace (Manage)" scope

- **Version updates**: Update version in `package.json` before each publish

- **README.md**: This becomes your extension's marketplace page - make it good!

- **License**: Make sure you have a LICENSE file (MIT recommended)

---

## After Publishing

1. Share the extension link with others
2. Update your README with installation instructions
3. Consider adding screenshots/GIFs to README
4. Monitor feedback and issues

Good luck! 🚀
