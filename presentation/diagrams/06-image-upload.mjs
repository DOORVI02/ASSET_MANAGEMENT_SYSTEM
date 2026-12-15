// Source: VT_project.txt, Figure 6. Report diagram reproduced without changing relationships.
import { writeDiagram } from "./write-diagram.mjs";

export const title = "Figure 6: Cloudinary image upload sequence";
export const diagram = "sequenceDiagram\n    participant Browser\n    participant EdgeFn as Edge Function\n    participant DB as PostgreSQL (RLS)\n    participant Cloudinary\n\n    Browser->>EdgeFn: request a signed upload\n    EdgeFn->>DB: verify JWT, profile, role, department, parent record\n    DB-->>EdgeFn: authorized / denied\n    EdgeFn-->>Browser: short-lived upload signature\n    Browser->>Cloudinary: upload (within allowed type/size)\n    Cloudinary-->>Browser: public id + upload result\n    Browser->>EdgeFn: finalize this attachment\n    EdgeFn->>Cloudinary: re-fetch authoritative metadata\n    Cloudinary-->>EdgeFn: real format, size, URL\n    EdgeFn->>DB: write/replace the attachment row";

await writeDiagram("06-image-upload", title, diagram);
