// Source: VT_project.txt, Figure 1. Condensed landscape adaptation.
import { writeDiagram } from "./write-diagram.mjs";

export const title = "Figure 1: Frontend-first, backend-later development sequence";
export const diagram = "flowchart LR\n A[Build and review<br/>mock UI] --> B[Freeze data<br/>contracts]\n B --> C[Schema<br/>and RLS]\n C --> D[Data and media<br/>integration]\n D --> E[Verification<br/>and hardening]";

await writeDiagram("01-development", title, diagram);
