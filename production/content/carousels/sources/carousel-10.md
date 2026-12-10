# Carousel 10 sources: What happens inside a computer

Id: dec26-10-inside-a-computer. Checked against carousel.json and caption.md. URLs were checked to resolve (HTTP 200) unless noted; where a publisher blocks automated fetch it is stated. Wikipedia is used only for background or where no standards body or vendor page fits.

| Slide | Claim | Verdict | Source |
|---|---|---|---|
| 2, caption | Computers take input, process it, produce output; storage keeps data. | Verified, simplified | https://en.wikipedia.org/wiki/Von_Neumann_architecture |
| 3, caption | The CPU repeats fetch, decode, execute for every instruction. | Verified, simplified (some texts add a write-back step) | https://en.wikipedia.org/wiki/Instruction_cycle |
| 4, caption | Chips are made of tiny electronic switches (transistors); on/off = 1/0. | Verified | https://en.wikipedia.org/wiki/Transistor ; https://en.wikipedia.org/wiki/Bit |
| 4 | 01001000 = 72 = "H"; 01101001 = 105 = "i" (ASCII). | Verified (checked: 72 = 0x48 = H; 105 = 0x69 = i) | https://www.rfc-editor.org/rfc/rfc20 |
| 5 | Memory hierarchy: registers, cache, RAM, storage; closer to CPU is faster and smaller. | Verified | https://en.wikipedia.org/wiki/Memory_hierarchy |
| 6 | Key press path: keyboard signal, OS passes to the active app, CPU runs the app's code, screen shows letter. | Verified, simplified (omits drivers, interrupts, GPU, display pipeline) | https://en.wikipedia.org/wiki/Interrupt ; https://en.wikipedia.org/wiki/Event_(computing) |
| 7 | Link in bio. | Promo: check live site | https://devfoundyacadamy.is-cool.dev/ |

## Flags
- Slide 6 is a deliberate simplification (see above); acceptable as "one key press" overview. Slide 3 "for every instruction": true of the textbook model; modern CPUs overlap stages (pipelining).
