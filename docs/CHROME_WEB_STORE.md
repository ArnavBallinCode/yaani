# Putting the extension in the Chrome Web Store

Checked against Google's publishing docs on 23 December 2026. Google says most reviews finish within a few days, but some take a few weeks, and new developers and new extensions can take longer. **Don't rely on it for the demo.** Use "Load unpacked" there.

## Steps

1. Open https://chrome.google.com/webstore/devconsole with the Google account that will own the extension. The account's email can't be changed later. Turn on 2-step verification for it.
2. Accept the agreement and pay the one-time registration fee.
3. On **Account**, fill in a publisher name, add a contact email and press the link Google sends to verify it.
4. Download https://yaani.angarkar.tech/yaani-extension.zip. Don't unzip it.
5. On **Items**, press **Add new item** and upload the zip.
6. Fill in **Store listing**, **Privacy** and **Distribution** with the text below.
7. Press **Submit for review**. To choose the publishing moment yourself, untick automatic publishing in that dialog. You then have 30 days after approval to publish.

To update later, raise `version` in `apps/extension/manifest.json`, deploy, and upload the new zip under **Package**. Each update is reviewed too.

## Store listing

**Description**

> Yaani reads the terms on the page you're on and tells you what could cost you money or make it hard to leave.
>
> Press the Yaani button on any page with terms. You get up to five points in simple words, in English, Hindi or Marathi, and you can listen to them. Yaani marks the exact line on the page behind each point, so you can check it yourself.
>
> Only want one part explained? Select it, right-click and choose "Explain with Yaani".
>
> Yaani reads a page only when you ask. The page's text is sent to Yaani's server and to Sarvam AI to be explained and spoken. Yaani doesn't save it. Please don't use it on pages with private details, such as your bank account or messages.
>
> Yaani can miss things. It isn't legal advice, and it never tells you whether to agree.

**Category:** Tools. **Language:** English.

**Icon:** `apps/extension/icons/128.png`

**Screenshots:** `docs/store/1-english.jpg` and `docs/store/2-marathi.jpg`, both 1280 × 800. They show the same panel opened by the website button, on a made-up company's terms. Replace them with shots of the extension's own side panel when you can.

## Privacy

**Single purpose**

> Explains the costly terms on the page the user chooses, in simple words and aloud, in English, Hindi or Marathi.

**Why each permission is needed**

| Permission | Reason |
|---|---|
| `activeTab` | Reads the current page's text only after the user presses the Yaani button or its menu item. |
| `scripting` | Runs the bundled `page.js` in that tab to read its text and mark the line behind each point. |
| `sidePanel` | Shows the explanation beside the page. |
| `contextMenus` | Adds "Explain with Yaani" to the right-click menu for selected text. |
| `storage` | Remembers that the user has seen the first message, and passes the chosen text to the panel. |

**Remote code:** No. Every script the extension runs is in the package. The side panel shows a page from `yaani.angarkar.tech` in an iframe. That page has no access to extension functions, and only exchanges messages with the panel.

**Data collected:** tick **Website content** only. Then tick all three certifications: no selling, no unrelated use, no use for credit or lending.

**Privacy policy:** https://yaani.angarkar.tech/privacy

## Distribution

Free, public, all regions (or India only).

## Test instructions

> No login needed. Open https://yaani.angarkar.tech/sample and press the Yaani button in the toolbar. For selected text, select a paragraph, right-click and choose "Explain with Yaani".
