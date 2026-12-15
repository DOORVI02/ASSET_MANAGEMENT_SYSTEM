// Source: VT_project.txt, Figure 2. Report diagram reproduced without changing relationships.
import { writeDiagram } from "./write-diagram.mjs";

export const title = "Figure 2: System architecture and request boundaries";
export const diagram = "flowchart TB\n    subgraph Browser\n        SPA[React + TypeScript SPA<br/>Vite build]\n    end\n    SPA -- \"email/password\" --> AUTH[Supabase Auth]\n    SPA -- \"queries under user JWT\" --> API[Supabase Data API]\n    API --> PG[(PostgreSQL<br/>constraints + RLS + audit)]\n    SPA -- \"signed request\" --> EF[Edge Functions<br/>sign / finalize / delete]\n    EF --> PG\n    EF -- \"server-side only\" --> CLOUD[Cloudinary]";

await writeDiagram("02-architecture", title, diagram);
