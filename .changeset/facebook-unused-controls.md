---
"postfast-mcp": patch
---

Facebook: `create_posts` no longer offers `facebookAllowComments` and `facebookPrivacy`. Facebook's API for publishing to Pages has no audience or comment setting, so neither was ever applied, and a post set to private would still go out public on the Page. The README controls table drops both.
