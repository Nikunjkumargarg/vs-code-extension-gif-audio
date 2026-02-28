# 🚀 Publishing Guide - Code Reactions

## ✅ Extension Name: **Code Reactions**

I've renamed your extension to **"Code Reactions"** - it's clear, professional, and memorable!

## 📋 Before Publishing Checklist

### 1. Update package.json

You need to update these fields in `package.json`:

- ✅ **name**: `code-reactions` (already set)
- ✅ **displayName**: `Code Reactions` (already set)
- ⚠️ **publisher**: Replace `YOUR_PUBLISHER_ID` with your actual publisher ID
- ⚠️ **repository**: Replace `YOUR_USERNAME` with your GitHub username (or remove if no repo)

### 2. Create Publisher Account

1. Go to: https://marketplace.visualstudio.com/manage
2. Sign in with Microsoft/GitHub account
3. Click "Create Publisher"
4. Choose a unique Publisher ID (e.g., your GitHub username)
5. Fill in your details

### 3. Optional: Create Icon

Create a `icon.png` file (128x128 pixels) for your extension icon, or remove the `"icon"` line from package.json.

### 4. Optional: GitHub Repository

If you want to host the code on GitHub:
1. Create a new repository
2. Update the `repository` field in package.json
3. Push your code

---

## 📦 Publishing Steps

### Step 1: Install VS Code Extension Manager

```bash
npm install -g @vscode/vsce
```

### Step 2: Update package.json

Edit `package.json` and replace:
- `"publisher": "YOUR_PUBLISHER_ID"` → Your actual publisher ID
- `"url": "https://github.com/YOUR_USERNAME/code-reactions"` → Your GitHub URL (or remove if no repo)

### Step 3: Package the Extension

```bash
vsce package
```

This creates a `.vsix` file you can test locally.

### Step 4: Test the Package (Optional)

Install the `.vsix` file locally to test:
```bash
code --install-extension code-reactions-1.0.0.vsix
```

### Step 5: Publish to Marketplace

**Option A: Direct Publish (Recommended)**
```bash
vsce publish
```

**First time?** You'll need a Personal Access Token:
1. Go to: https://dev.azure.com
2. User Settings → Personal Access Tokens
3. Create token with "Marketplace (Manage)" scope
4. Use it when prompted by `vsce publish`

**Option B: Manual Upload**
1. Go to: https://marketplace.visualstudio.com/manage
2. Click "New extension"
3. Select "Visual Studio Code"
4. Upload your `.vsix` file

---

## 🎉 After Publishing

1. **Wait a few minutes** - Extension appears in marketplace
2. **Share the link**: `https://marketplace.visualstudio.com/items?itemName=YOUR_PUBLISHER_ID.code-reactions`
3. **Update README** with installation instructions (already done!)
4. **Monitor feedback** and respond to users

---

## 📝 What's Already Done

✅ Extension renamed to "Code Reactions"
✅ README.md updated for marketplace
✅ CHANGELOG.md created
✅ LICENSE file created (MIT)
✅ Configuration updated
✅ .vscodeignore updated
✅ All code updated with new name

---

## 🔄 Future Updates

When you want to publish an update:

1. Update version in `package.json` (e.g., `1.0.1`)
2. Update `CHANGELOG.md` with new features
3. Run `vsce publish` again

---

## 💡 Tips

- **Screenshots**: Add screenshots to your README for better visibility
- **Keywords**: Already added good keywords for discoverability
- **Categories**: Set to "Other" and "Visualization"
- **Version**: Start with 1.0.0 for first release

Good luck with publishing! 🚀
