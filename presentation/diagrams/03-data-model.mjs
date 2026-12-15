// Source: VT_project.txt, Figure 3. Report diagram reproduced without changing relationships.
import { writeDiagram } from "./write-diagram.mjs";

export const title = "Figure 3: Machine-centred data model";
export const diagram = "erDiagram\n    DEPARTMENTS ||--o{ MACHINES : \"owns\"\n    MACHINES ||--o{ MACHINE_PARTS : \"has installed\"\n    MACHINE_PARTS ||--o{ PART_REPLACEMENTS : \"replaced via\"\n    MACHINES ||--o{ MAINTENANCE_PLANS : \"scheduled under\"\n    MACHINES ||--o{ MAINTENANCE_RECORDS : \"serviced via\"\n    MACHINES ||--o{ REPAIRS : \"repaired via\"\n    MACHINES ||--o{ ATTACHMENTS : \"illustrated by\"\n    REPAIRS ||--o{ ATTACHMENTS : \"documented by\"\n    PROFILES ||--o{ AUDIT_LOGS : \"recorded by\"\n    PROFILES }o--o{ DEPARTMENTS : \"scoped to\"";

await writeDiagram("03-data-model", title, diagram);
