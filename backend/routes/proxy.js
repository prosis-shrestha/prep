const express = require("express");
const axios = require("axios");
const cheerio = require("cheerio");
const { URL } = require("url");
const Website = require("../models/Website");
const router = express.Router();

// --- Proxy Route (Revised) ---
router.get("/:websiteId/:variationId/*", async (req, res) => {
  try {
    const { websiteId, variationId } = req.params;
    const targetUrl = req.params[0];

    if (!targetUrl) {
      return res.status(400).send("Target URL is missing.");
    }

    const website = await Website.findById(websiteId);
    if (!website) {
      return res.status(404).send("Website configuration not found.");
    }
    const variation = website.variations.id(variationId);
    if (!variation) {
      return res.status(404).send("Variation configuration not found.");
    }

    // Fetch target resource
    // const response = await axios.get(targetUrl, {
    //   headers: {
    //     ...req.headers, // forward client headers
    //     host: new URL(targetUrl).host,
    //     "user-agent": "Mozilla/5.0",
    //   },
    //   responseType: "arraybuffer",
    //   decompress: false, // prevent axios from auto-decompressing, keep headers consistent
    // });

    const response = await axios.get(targetUrl, {
      headers: {
        ...req.headers,
        host: new URL(targetUrl).host,
        "user-agent": "Mozilla/5.0",
        "accept-encoding": "identity",
      },
      responseType: "arraybuffer",
      decompress: true,
    });

    const contentType = response.headers["content-type"] || "";
    const targetUri = new URL(targetUrl);

    // Construct proxy base for rewriting
    const proxyBase = `/proxy/${websiteId}/${variationId}/`;

    // Copy original headers (excluding hop-by-hop headers like transfer-encoding)
    Object.entries(response.headers).forEach(([key, value]) => {
      if (
        !["transfer-encoding", "content-encoding", "content-length"].includes(
          key.toLowerCase()
        )
      ) {
        res.setHeader(key, value);
      }
    });

    // Helper: rewrite absolute + relative URLs to pass back through proxy
    const rewriteContent = (text) => {
      if (!text) return text;

      // Replace absolute URLs with proxied versions
      let rewritten = text.replace(
        new RegExp(
          targetUri.origin.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&"),
          "g"
        ),
        proxyBase + targetUri.origin
      );

      // rewritten = text.replace(
      //   new RegExp(
      //     targetUri.origin.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&"),
      //     "g"
      //   ),
      //   proxyBase + targetUri.origin // ✅ keeps https://github.com intact
      // );

      // Handle protocol-relative URLs (//example.com/...)
      rewritten = rewritten.replace(
        new RegExp(`//${targetUri.hostname}`, "g"),
        `${proxyBase}${targetUri.protocol}//${targetUri.hostname}`
      );

      // Handle relative URLs in CSS/JS/HTML like url('/path') or src="/path"
      rewritten = rewritten.replace(
        /(["'(])\/([^"'()]+)(["')])/g,
        `$1${proxyBase}${targetUri.origin}/$2$3`
      );

      return rewritten;
    };

    if (contentType.includes("text/html")) {
      // HTML → decode, rewrite, inject editor
      let html = Buffer.from(response.data).toString("utf-8");
      html = rewriteContent(html);

      // Load into cheerio to safely inject script
      const $ = cheerio.load(html);

      // Rewriting attributes already done via regex, keep as-is
      // Inject editor script at the end
      const editorScript = `
<script>
document.addEventListener('DOMContentLoaded', () => {
let changes = [];
const originalState = new Map();

// --- Editor UI ---
const editorUI = document.createElement('div');
editorUI.style.position = 'fixed';
editorUI.style.bottom = '20px';
editorUI.style.left = '50%';
editorUI.style.transform = 'translateX(-50%)';
editorUI.style.padding = '10px 20px';
editorUI.style.backgroundColor = '#2c3e50';
editorUI.style.color = 'white';
editorUI.style.borderRadius = '8px';
editorUI.style.zIndex = '999999';
editorUI.style.boxShadow = '0 4px 15px rgba(0,0,0,0.2)';
editorUI.style.display = 'flex';
editorUI.style.gap = '15px';
editorUI.style.fontFamily = 'sans-serif';

const saveButton = document.createElement('button');
saveButton.innerText = 'Save Changes';
saveButton.style.all = 'unset';
saveButton.style.padding = '8px 15px';
saveButton.style.backgroundColor = '#27ae60';
saveButton.style.cursor = 'pointer';
saveButton.style.borderRadius = '5px';

const toggleButton = document.createElement('button');
toggleButton.innerText = 'Show Original';
toggleButton.style.all = 'unset';
toggleButton.style.padding = '8px 15px';
toggleButton.style.backgroundColor = '#3498db';
toggleButton.style.cursor = 'pointer';
toggleButton.style.borderRadius = '5px';
let isOriginal = false;

editorUI.appendChild(toggleButton);
editorUI.appendChild(saveButton);
document.body.appendChild(editorUI);

// --- Helper to create a unique CSS selector ---
function getCssSelector(el) {
if (!(el instanceof Element)) return;
let path = [];
while (el.nodeType === Node.ELEMENT_NODE) {
let selector = el.nodeName.toLowerCase();
if (el.id) {
selector += '#' + el.id;
path.unshift(selector);
break;
} else {
let sib = el, nth = 1;
while (sib = sib.previousElementSibling) {
if (sib.nodeName.toLowerCase() == selector) nth++;
}
if (nth != 1) selector += ":nth-of-type("+nth+")";
}
path.unshift(selector);
el = el.parentNode;
}
return path.join(" > ");
}

// --- Apply existing changes on load ---
const existingChanges = ${JSON.stringify(variation.changes)};
existingChanges.forEach(change => {
const element = document.querySelector(change.selector);
if (element) {
if (!originalState.has(element)) {
originalState.set(element, element.innerText);
}
element.innerText = change.newText;
}
});

// --- Event Listeners ---
document.body.addEventListener('click', (e) => {
// Prevent clicks on our own UI from triggering edits
if (editorUI.contains(e.target)) return;

e.preventDefault();
e.stopPropagation();

const target = e.target;
// Make sure we are editing a text-based element
if (target.children.length === 0 && target.innerText) {
if (!originalState.has(target)) {
originalState.set(target, target.innerText);
}
target.contentEditable = true;
target.focus();
target.style.outline = '2px dashed #2980b9';

target.addEventListener('blur', () => {
target.contentEditable = false;
target.style.outline = 'none';
const newText = target.innerText;
const selector = getCssSelector(target);

// Check if text actually changed from original
const originalText = originalState.get(target);
if (newText !== originalText) {
// Remove old change for this selector if it exists
changes = changes.filter(c => c.selector !== selector);
// Add the new change
changes.push({ selector, newText });
}
console.log('Current Changes:', changes);
}, { once: true });
}
}, true);

saveButton.addEventListener('click', async () => {
saveButton.innerText = 'Saving...';
try {
const response = await fetch('/api/variations/${websiteId}/${variationId}', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ changes })
});
if (response.ok) {
// Redirect to homepage on successful save
window.location.href = '/';
} else {
alert('Failed to save changes.');
saveButton.innerText = 'Save Changes';
}
} catch (err) {
console.error('Save error:', err);
alert('An error occurred while saving.');
saveButton.innerText = 'Save Changes';
}
});

toggleButton.addEventListener('click', () => {
isOriginal = !isOriginal;
toggleButton.innerText = isOriginal ? 'Show Variation' : 'Show Original';

if (isOriginal) {
// Revert to original text
originalState.forEach((text, element) => {
element.innerText = text;
});
} else {
// Re-apply all current changes
const allChanges = [...existingChanges, ...changes];
const latestChanges = allChanges.reduce((acc, change) => {
acc[change.selector] = change.newText;
return acc;
}, {});

for (const selector in latestChanges) {
const element = document.querySelector(selector);
if (element) {
element.innerText = latestChanges[selector];
}
}
}
});
});
</script>
`;
      $("body").append(editorScript);

      res.setHeader("content-type", "text/html; charset=utf-8");
      res.send($.html());
    } else if (
      contentType.includes("application/javascript") ||
      contentType.includes("application/x-javascript") ||
      contentType.includes("text/javascript") ||
      contentType.includes("text/css") ||
      contentType.includes("application/json")
    ) {
      // Text-based assets (JS, CSS, JSON) → rewrite inline URLs
      let text = Buffer.from(response.data).toString("utf-8");
      text = rewriteContent(text);

      res.setHeader("content-type", contentType);
      res.send(text);
    } else {
      // Binary assets (images, fonts, etc.) → just pipe through
      res.setHeader("content-type", contentType);
      res.send(response.data);
    }
  } catch (error) {
    console.error("Proxy Error:", error.message);
    res.status(500).send(`Error fetching the URL. ${error.message}`);
  }
});

module.exports = router;
