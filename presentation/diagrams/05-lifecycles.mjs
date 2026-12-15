// Source: VT_project.txt, Figure 5. Report diagram reproduced without changing relationships.
import { writeDiagram } from "./write-diagram.mjs";

export const title = "Figure 5: Maintenance and repair lifecycle states";
export const diagram = "stateDiagram-v2\n    state \"Maintenance record lifecycle\" as MAINT {\n        direction TB\n        state \"Scheduled\" as MSch\n        state \"In progress\" as MProg\n        state \"Completed\" as MDone\n        state \"Cancelled\" as MCanc\n        [*] --> MSch\n        MSch --> MProg : start\n        MSch --> MDone : log work directly\n        MProg --> MDone : record findings/actions\n        MSch --> MCanc : cancel with reason\n        MProg --> MCanc : cancel with reason\n        MDone --> MProg : reopen\n    }\n    state \"Repair record lifecycle\" as REP {\n        direction TB\n        state \"Reported\" as RRep\n        state \"In progress\" as RProg\n        state \"Waiting for parts\" as RWait\n        state \"Completed\" as RDone\n        state \"Cancelled\" as RCanc\n        [*] --> RRep\n        RRep --> RProg : begin repair\n        RProg --> RWait : parts unavailable\n        RWait --> RProg : parts arrive\n        RProg --> RDone : diagnosis + resolution logged\n        RRep --> RCanc : cancel\n        RWait --> RCanc : cancel\n    }";

await writeDiagram("05-lifecycles", title, diagram);
