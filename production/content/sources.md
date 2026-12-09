# Sources for educational claims — December 2026

Every fact shown on screen traces to the numbered sources below (per film / carousel). "Checked" items are arithmetic verified in-house. Each script in `production/content/scripts/` lists the FACTS and DON'T SAY notes.

## 2026-12-01 — What is DevFoundy?

1. /Users/epikkenta/Desktop/Devfoundy content/Devfoundy-content-formula/docs/BRAND_GUIDELINES.md ("Who DevFoundy is (owner-supplied copy)", Copy section, colour tokens #fb633e/#0d0c11): owner-supplied description, allowed-claims rule, tagline, colours.
2. /Users/epikkenta/Desktop/Devfoundy content/Devfoundy-content-formula/docs/VIDEO_FORMULA.md (beat sheet and overlay table): the film's on-screen lines "Ideas deserve to become reality.", "Build. Learn. Innovate.", "Technology with purpose.", "Education without barriers.", tagline, URL.
3. https://devfoundyacadamy.is-cool.dev/ (opened 2026-12-09, home): headline "Learn the technology. Build the future."; "Free, practical technology education from DevFoundy. Learn concepts, practise skills, build real projects."; "Not an accredited institution. Certificates are completion records."; sections Courses, Pathways, Labs, My learning, About, Certificates, Verify a certificate. The home page itself states NO course number.
4. https://devfoundyacadamy.is-cool.dev/#/courses (opened in a rendered browser 2026-12-09): "54 published courses and 19 in development across 6 schools."; list header "73 courses · 54 published"; six subject areas: Artificial Intelligence; Programming & Software Development; Computer Science & Engineering; Creative Technology; Professional Development; Education & Learning Design. (Static fetch shows only "Loading..."; it is a JS single-page app, so check in a real browser.)
5. https://devfoundyacadamy.is-cool.dev/#/about (opened in a rendered browser 2026-12-09): "DevFoundy Academy is the free education project of DevFoundy, an independent developer studio."; "Today the Academy has 54 published courses. Another 19 are planned and listed as 'in development'."; code exercises run in sandboxed Web Workers (Pyodide, SQLite in WebAssembly); "There are no advertising or analytics trackers."; certificates are self-issued completion records, "not an accredited institution".
Live-site summary: it states 54 published + 19 in development (73 total) across 6 schools. "More than 50" would also be true but the exact figure is available, so use it and re-check on render day.
Note: /data/courses.json returned 404 on the live site; the brand doc's courses.json check applies to the film repo only.

## 2026-12-02 — How computers understand binary

1. https://en.wikipedia.org/wiki/Transistor : transistor works as amplifier and electrically controlled switch; "commonly used in digital circuits as electronic switches"; logic gates built from them. (Wikipedia, orientation only.)
2. https://en.wikipedia.org/wiki/Bit : bit = binary digit, two values; stored as two voltage/current levels etc.; "A group of eight bits is called one byte."; Shannon 1948 / Tukey 1947. (The page does not state 256 values; that is arithmetic.)
3. https://en.wikipedia.org/wiki/Logic_level : logic levels as voltage ranges, undefined between; TTL low 0-0.8 V, high 2 V-VCC (5 V +/-5% for 7400); CMOS low 0-30% VDD, high 70-100% VDD.
4. https://en.wikipedia.org/wiki/ASCII : 'A' = 100 0001 = 65 = hex 41; 'a' = 110 0001 = 97; ASCII encodes values 0-127 "storable as a seven-bit integer".

## 2026-12-03 — Why computers use hexadecimal

1. https://en.wikipedia.org/wiki/Nibble : nibble = four bits = half a byte, 16 values, one hex digit; byte = two nibbles.
2. https://developer.mozilla.org/en-US/docs/Web/CSS/hex-color : #RRGGBB / #RGB syntax, 00-ff (255) per channel, case-insensitive, #f09 -> #ff0099, sRGB.
3. /Users/epikkenta/Desktop/Devfoundy content/Devfoundy-content-formula/docs/BRAND_GUIDELINES.md : token orange = #fb633e (the mark's tile).
Arithmetic (not a web source): 0xFB = 251, 0x63 = 99, 0x3E = 62, verified by hand and by place values (see script).

## 2026-12-04 — How AI actually learns

1. https://developers.google.com/machine-learning/crash-course/linear-regression : y' = b + w1x1 (bias, weight, feature); weights and bias learned from data; features/label (car weight vs mpg example).
2. https://developers.google.com/machine-learning/crash-course/linear-regression/loss : definition of loss; training minimizes loss.
3. https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent : iterative; randomized weights near zero; step in direction of negative slope; convergence.
4. https://developers.google.com/machine-learning/crash-course/neural-networks/backpropagation : backpropagation = most common NN training algorithm; makes gradient descent feasible for multi-layer networks; vanishing/exploding gradients caveats.
5. https://devfoundyacadamy.is-cool.dev/#/courses : "Introduction to Artificial Intelligence" is listed among the 54 published courses (also published: Large Language Models Explained, Prompt Engineering Fundamentals). Used only for the end card.

## 2026-12-05 — What happens when you visit a website?

1. https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works : DNS "address book" analogy; HTTP request over TCP/IP; "200 OK"; packets; browser assembles the page.
2. https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work : DNS lookup (cached after first visit), TCP three-way handshake (SYN, SYN-ACK, ACK), TLS 1.3 = 1 round trip / TLS 1.2 = 2, HTTP GET, first ~14 KB chunk, DOM/CSSOM -> render tree -> layout -> paint.
3. https://devfoundyacadamy.is-cool.dev/#/courses (opened 2026-12-09): "HTML and CSS Foundations" is a published course; its description begins "Learn how browsers turn HTML and C...". End card only.

## 2026-12-06 — Why programmers use Git

1. https://git-scm.com/book/en/v2/Getting-Started-About-Version-Control : version control definition; manual copying "incredibly error prone"; local/centralized/distributed; every clone is a full backup.
2. https://git-scm.com/book/en/v2/Getting-Started-A-Short-History-of-Git : created 2005 by Linus Torvalds after BitKeeper relationship ended; design goals.
3. https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F : snapshots, local operations, SHA-1 40-hex IDs (example 24b9da65...), generally only adds data, three states.
4. https://devfoundyacadamy.is-cool.dev/#/courses (opened 2026-12-09 in a rendered browser): catalogue lists "Git and GitHub" (Programming, Beginner, B·01) with description "Learn how Git records your project's history, how to branch, merge and undo safely, and how to collaborate and publish with GitHub pull requests, Pages and Actions."

## 2026-12-07 — How QR codes work

1. https://www.qrcode.com/en/history/ : Denso Wave announced QR Code in 1994; Masahiro Hara + one team member; finder squares; 1:1:3:1:1 ratio; "quick response"; ~7,000 numerals; read >10x faster than other codes.
2. https://en.wikipedia.org/wiki/QR_code : three finder patterns (corners); size 4v+17; V1 21x21, V40 177x177; Reed-Solomon; V1-L 26 bytes (19+7); format info BCH 5 bits stored twice; masking; capacity at V40-L. (Wikipedia, orientation; first ~100k chars read; timing patterns not covered there.)
3. https://www.qrcode.com/en/about/error_correction.html : error correction implemented by adding a Reed-Solomon Code; Level M (15%) most often selected; Q = 25% (the L and H percentages are in an image on that page).
4. https://www.qrcode.com/en/about/standards.html : ISO/IEC 18004; Denso Wave waived Patent No. 2938338 for standardised QR Codes; levels L ~7%, M ~15%, Q ~25%, H ~30% of codewords; AIM standard Oct 1997.
5. https://www.thonky.com/qr-code-tutorial/module-placement-matrix : third-party tutorial (not a standards body): finder patterns in three corners, separators, alignment patterns required from version 2, timing patterns = two lines of alternating dark/light modules (row 6 / column 6). Secondary; verify against ISO/IEC 18004 before using on screen.
Also checked: en.wikipedia.org/wiki/QR_code beyond char 100,000 (references only; no structure text). Wikipedia lists "1994 introductions".

## 2026-12-08 — RAM vs storage

1. https://en.wikipedia.org/wiki/Dynamic_random-access_memory : capacitor + transistor per cell; refresh every 64 ms or less (JEDEC); volatile; commonly used as main memory.
2. https://en.wikipedia.org/wiki/Volatile_memory : "requires power to maintain the stored information"; most general-purpose RAM is volatile.
3. https://en.wikipedia.org/wiki/Flash_memory : non-volatile; floating-gate transistors; NAND in USB drives, SSDs, phones; block erase; limited program/erase cycles; retention loss.
4. https://gist.github.com/jboner/2841832 : "Latency Comparison Numbers (~2012 except when noted)": L1 0.5 ns; main memory 100 ns; 4K random SSD read 150,000 ns; 1 MB sequential from memory 250,000 ns, from SSD 1,000,000 ns (~4x memory). Commenters note these are estimates and ignore queuing/contention.

## 2026-12-09 — Why bugs are called bugs

1. https://en.wikipedia.org/wiki/Software_bug : "bug" jargon since at least the 1870s; Edison letter cited as 13 Nov 1878; 1947 Mark II moth; Hopper "popularized" the story; operators incl. William "Bill" Burke probably making a pun; says it does not state Hopper found it. (Secondary; first ~100k chars read.)
2. https://www.computerhistory.org/tdih/september/9/ : Computer History Museum: 9 Sep 1947, Harvard Mark II, moth between relay contacts taped into logbook "First actual case of bug being found."; Hopper "present" per CHM and "popularized the story in her public lectures".
3. https://www.si.edu/object/log-book-computer-bug:nmah_334663 : Smithsonian NMAH catalogue entry for the logbook. NOT OPENED (HTTP 403 and a Cloudflare bot challenge in a real browser; I did not try to bypass it). Nothing in the script relies on it except the optional credit.
4. https://edisondigital.rutgers.edu/document/LB003487 : Edison Papers (Rutgers) catalogue entry, opened in a browser: letter from Thomas Alva Edison to Theodore Puskas, 13 November 1878, editor's note "TAE on process of invention re electric light". The entry has no transcription, so the "Bugs" wording itself rests on Wikipedia [1].

## 2026-12-10 — How search engines work

1. https://developers.google.com/search/docs/fundamentals/how-search-works : three stages; Googlebot; links and sitemaps; renders with a recent Chrome; canonical; indexing not guaranteed; hundreds of ranking factors.
2. https://en.wikipedia.org/wiki/Search_engine_indexing : purpose of the index; inverted index maps words to documents; tokenization; index vs sequential scan.
3. https://en.wikipedia.org/wiki/PageRank : links as votes; random surfer; Page & Brin, Stanford; 1998 paper "The anatomy of a large-scale hypertextual Web search engine"; Google now uses many other signals.
Not opened: the original 1998 paper (infolab.stanford.edu refused the connection).

## 2026-12-11 — Why GPUs are good at AI

1. https://blogs.nvidia.com/blog/2009/12/16/whats-the-difference-between-a-cpu-and-a-gpu : CPU "just a few cores" and a few threads; GPU "hundreds of cores", "thousands of threads simultaneously"; serial vs parallel. (2009 vendor post; the core counts are dated.)
2. https://blogs.nvidia.com/blog/why-gpus-are-great-for-ai : "thousands of cores, tiny calculators working in parallel"; Tensor Cores "60x more powerful than the first-generation designs" for matrix math. (Vendor claim.)
3. https://docs.nvidia.com/deeplearning/performance/dl-performance-matrix-multiplication/index.html : GEMM is a fundamental building block; tiles assigned to thread blocks; SMs; A100 has 108 SMs; Tensor Cores.
4. https://docs.nvidia.com/cuda/cuda-programming-guide/01-introduction/programming-model.html : kernel launch starts many threads in parallel; blocks and grids; SIMT.
Not confirmed: the CUDA C programming guide's statement that GPUs devote more transistors to data processing (the page I opened did not contain it), so it is not used.
5. https://developer.nvidia.com/blog/cuda-refresher-reviewing-the-origins-of-gpu-computing : GPUs "were originally designed for running games and graphics workloads that were highly parallel in nature."
6. https://devfoundyacadamy.is-cool.dev/#/courses : "Introduction to Artificial Intelligence" is listed among the 54 published courses (end card only).

## 2026-12-12 — How encryption protects information

1. https://en.wikipedia.org/wiki/Symmetric-key_algorithm : same key for encrypt and decrypt; key-distribution drawback; AES example approved by NIST December 2001 (128-bit blocks); better for bulk encryption.
2. https://csrc.nist.gov/pubs/fips/197/final : NIST FIPS 197 (AES): AES-128/192/256, 128-bit blocks, first published 2001, updated May 2023 (editorial).
3. https://en.wikipedia.org/wiki/Public-key_cryptography : key pairs; encryption with the public key, decryption with the private; hybrid use with symmetric keys in TLS/SSH/PGP; Diffie-Hellman 1976; RSA 1977/1978; authenticity caveat and certificate authorities.
4. https://developer.mozilla.org/en-US/docs/Web/Security/Transport_Layer_Security : TLS handshake (version, cipher suite, server authentication, secret key), encryption/integrity/authentication, HTTPS vs man-in-the-middle, TLS 1.3 current.
5. https://devfoundyacadamy.is-cool.dev/#/courses (opened 2026-12-09, rendered): catalogue lists "Cybersecurity Fundamentals" (Computer Science, Beginner, C·02), description mentions "cryptography basics".
Not opened (HTTP 403): Cloudflare learning pages on asymmetric encryption and TLS handshake.

## 2026-12-13 — Why restarting fixes problems

1. https://en.wikipedia.org/wiki/Memory_leak : definition; slowdown/crash; memory released when the application terminates; slow leaks covered over by restarts; contributes to software aging.
2. https://en.wikipedia.org/wiki/Software_aging : software aging causes; software rejuvenation methods (reboot, flushing kernel tables, garbage collection, reinitialise); Apache restarts processes after a set number of requests.
3. https://en.wikipedia.org/wiki/Hang_(computing) : definition of hang; infinite waits, deadlock, resource exhaustion; remedies (kill process, reboot, watchdog timer).

## 2026-12-14 — How neural networks work

1. https://developers.google.com/machine-learning/crash-course/neural-networks/nodes-hidden-layers : neurons, hidden layers, weighted sum + bias, parameters = weights + biases, linear-on-linear stays linear. (Activation functions are deferred on that page.)
2. https://developers.google.com/machine-learning/crash-course/neural-networks/backpropagation : backpropagation = most common NN training algorithm; makes gradient descent feasible; vanishing/exploding gradients; dead ReLU (outputs 0 when weighted sum < 0).
3. https://developers.google.com/machine-learning/crash-course/linear-regression/loss : loss definition; training minimises loss.
4. https://devfoundyacadamy.is-cool.dev/#/courses : "Introduction to Artificial Intelligence" is listed among the 54 published courses. Used only for the end card.

## 2026-12-15 — What happens when you press Enter?

1. https://tiswww.case.edu/php/chet/readline/rluserman.html : GNU Readline user manual: line-editing utility; Return/Enter accepts the entire line regardless of cursor position; accept-line bound to Newline/Return; editing keys before Enter.
2. https://www.gnu.org/software/bash/manual/html_node/Shell-Operation.html : GNU Bash manual: read input, tokenize, parse, expand, redirect, execute, wait and record exit status.
3. https://man7.org/linux/man-pages/man2/fork.2.html : fork() creates a new process by duplicating the calling process; separate memory spaces.
4. https://man7.org/linux/man-pages/man2/execve.2.html : execve() executes a program; the program currently run by the calling process is replaced with a new program.
5. https://en.wikipedia.org/wiki/Enter_key : Enter vs Return history; Enter triggers the interface's default action such as running a typed command.
6. https://man7.org/linux/man-pages/man3/termios.3.html : canonical mode (line-by-line input, ERASE/KILL editing). Context only, NOT used on screen (Bash prompts use Readline).
Not opened: Bash manual "Command Search and Execution" (builtins / PATH); the page I fetched was only a table of contents. Builtins (e.g. cd) run without a new program, so the fork/exec beat describes external commands: add "for external programs" to the narration.

## 2026-12-16 — How video games render graphics

1. https://en.wikipedia.org/wiki/Graphics_pipeline : pipeline overview; vertex shader does most geometry computation on modern hardware; rasterization creates fragments; fragment shader per fragment; fragment -> pixel in frame buffer; double buffering; Z-buffer for hidden-surface determination.
2. https://en.wikipedia.org/wiki/Z-buffering : depth buffer stores depth per pixel; closer fragment replaces stored value, otherwise discarded; hidden-surface removal.
3. https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work : "must take the browser less than 16.67ms" for smooth scrolling and animation (a browser context, used here only to corroborate the 1000/60 arithmetic).
4. https://en.wikipedia.org/wiki/Frame_rate : frame rate in games; 60 fps "considered the minimum frame rate for smoothly animated game play" (PC Gamer quote); frame time vs frame rate; averages can mask poor frame time.
Not accessible: Khronos OpenGL "Rendering Pipeline Overview" (HTTP 403 after redirect).

## 2026-12-17 — Why coding languages exist

(All opened/checked 2026-12-09 unless noted.)

1. https://en.wikipedia.org/wiki/Assembly_language — Assembly vs machine code, MOV AL,61h = B0 61, assembler role (secondary, orientation; example verified by opening page).
2. https://www.ibm.com/history/fortran — IBM history: Fortran created 1954, commercial release 1957, 'formula translation'.
3. https://www.nokia.com/bell-labs/about/dennis-m-ritchie/chist.html — Dennis Ritchie, 'The Development of the C Language' abstract: devised in the early 1970s for the nascent Unix OS.
4. https://docs.python.org/3/faq/general.html — Python FAQ: Guido van Rossum posted to USENET in February 1991.

## 2026-12-18 — How the internet crosses oceans

(All opened/checked 2026-12-09 unless noted.)

1. https://www2.telegeography.com/submarine-cable-faqs-frequently-asked-questions — TeleGeography FAQ (2026): garden-hose width, hair-width fibre, 600+ active and planned, 1.5M+ km, deep sea laid on floor, light signals, ships recover/re-lay cables.
2. https://resources.telegeography.com/2023-mythbusting-part-3 — TeleGeography (4 May 2023): 'over 99% of intercontinental data traffic' confirmed true, no precise calc possible.
3. https://www.itu.int/en/mediacentre/backgrounders/Pages/submarine-cable-resilience.aspx — ITU backgrounder: 170+ repairs in 2025 per ICPC; also says '99% of the world's Internet traffic' (looser wording - do not copy).
4. https://en.wikipedia.org/wiki/Submarine_communications_cable — Secondary: repeaters with erbium-doped fibre amplifiers, DC power feed via the cable conductor.

## 2026-12-19 — What is an API?

(All opened/checked 2026-12-09 unless noted.)

1. https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview — MDN: HTTP is client-server; messages are requests and responses.
2. https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/200 — MDN: 200 OK and meaning for GET.
3. https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/404 — MDN: 404 Not Found definition.
4. https://www.rfc-editor.org/rfc/rfc8259 — RFC 8259: JSON definition.
5. https://jsonplaceholder.typicode.com/todos/1 — Live response checked with curl on 2026-12-09 (userId 1, id 1, title, completed false). Illustrative test data.

## 2026-12-20 — How computers compress files

(All opened/checked 2026-12-09 unless noted.)

1. https://en.wikipedia.org/wiki/Lossless_compression — Secondary: lossless vs lossy, ZIP/PNG/FLAC vs MP3, pigeonhole limit.
2. https://www.w3.org/TR/png-3/ — W3C PNG specification abstract: PNG is a format for lossless storage of raster images.
3. https://en.wikipedia.org/wiki/Run-length_encoding — Secondary: RLE definition and 67 -> 18 character example (recounted by script).
4. https://en.wikipedia.org/wiki/Huffman_coding — Secondary: method (merge two least-probable nodes), prefix-free codes; the ABRACADABRA numbers were computed with a Python script on 2026-12-09.

## 2026-12-21 — Why AI sometimes gets things wrong

(All opened/checked 2026-12-09 unless noted.)

1. https://developers.google.com/machine-learning/glossary/language — Google ML glossary: language model definition; confabulation is a synonym for hallucination.
2. https://arxiv.org/abs/2509.04664 — Kalai, Nachum, Vempala, Zhang, 'Why Language Models Hallucinate' (arXiv, 4 Sep 2025) abstract.
3. https://developers.google.com/machine-learning/crash-course/llm/transformers — Google ML crash course: LLMs predict tokens; hallucinations listed as a challenge.
4. https://developers.google.com/machine-learning/crash-course/llm — Google ML crash course: 'What is a language model?' (tokens: words, subwords or characters).

## 2026-12-22 — How recommendation algorithms work

(All opened/checked 2026-12-09 unless noted.)

1. https://developers.google.com/machine-learning/recommendation/overview/types — Google ML course, 'Recommendation systems overview' (updated 2025-08-25): candidate generation, scoring, re-ranking; re-ranking for diversity, freshness, fairness.
2. https://developers.google.com/machine-learning/recommendation/collaborative/basics — Google ML course: collaborative filtering recommends to user A based on a similar user B; user-item feedback matrix.
3. https://developers.google.com/machine-learning/recommendation/content-based/basics — Google ML course: content-based filtering uses item features to recommend similar items.

## 2026-12-23 — How GPS knows where you are

(All opened/checked 2026-12-09 unless noted.)

1. https://archive.gps.gov/systems/gps/space/ — GPS.gov Space Segment: 24 committed, 31 operational (as of 3 Jul 2023), ~20,200 km, six planes, at least four visible, twice a day. Site notes content not updated since Feb 2025. Same text at https://www.gps.gov/node/198.
2. https://www.nasa.gov/directorates/somd/space-communications-navigation-program/gps/ — NASA: satellites transmit position and time; at least 24, more than 30 operational; ~20,200 km; redundant atomic clocks; receivers calculate signal travel time.
3. https://courses.ems.psu.edu/natureofgeoinfo/web/node/1796 — Penn State, Nature of Geographic Information, Satellite Ranging: Distance = speed of light x time difference; atomic clocks vs cheaper receiver clocks; 1, 2, 3 satellite spheres; four ranges for a 3D fix; minimum four always in view.
4. https://en.wikipedia.org/wiki/Global_Positioning_System — Secondary: four unknowns (x, y, z, clock offset); three suffice if one variable is known; 38 microseconds/day relativity net.
5. https://physicstoday.aip.org/features/relativity-and-the-global-positioning-system — Ashby, Physics Today: gravity and velocity effects net a shift of 38 microseconds/day.

## 2026-12-24 — How technology connects the world

(All opened/checked 2026-12-09 unless noted.)

1. https://www.history.com/articles/first-transatlantic-telegraph-cable — HISTORY (updated 28 May 2025): 16 Aug 1858 inaugural message Victoria to Buchanan; cable stopped working weeks later.
2. https://ethw.org/Milestones:Landing_of_the_Transatlantic_Cable,_1866 — IEEE ETHW milestone: landing at Heart's Content, 27 July 1866; permanent link between old and new world.
3. https://guides.loc.gov/chronicling-america-telephone-invention — Library of Congress guide timeline: 7 Mar 1876 patent 174,465; 10 Mar 1876 Bell called Watson. Cross-check: https://www.history.com/this-day-in-history/march-10/speech-transmitted-by-telephone
4. https://www.lk.cs.ucla.edu/internet_first_words.html — Kleinrock/UCLA: 29 Oct 1969 22:30 UCLA to SRI, 'lo' then crash.
5. https://www.icann.org/en/blogs/details/the-first-message-transmission-29-10-2019-en — ICANN blog on the first message: 10:30 pm, UCLA to SRI, Charley Kline; only 'lo' arrived (crash point worded slightly differently).
6. https://home.cern/science/computing/the-birth-of-the-web/short-history-web/ — CERN: first proposal March 1989; first server/browser by end of 1990; 1991 Berners-Lee released WWW software.
7. https://www2.telegeography.com/submarine-cable-faqs-frequently-asked-questions — TeleGeography FAQ: over 1.5 million km in service (early 2026).

## 2026-12-25 — The technology behind Christmas lights

(All opened/checked 2026-12-09 unless noted.)

1. https://blogs.loc.gov/loc/2017/12/trending-who-invented-electric-christmas-lights/ — Library of Congress blog: 1882 Johnson hand-wired 80 red, white and blue bulbs; rotating tree; Edison's 1880 Menlo Park strands; 1903 GE kits.
2. https://www.guinnessworldrecords.com/world-records/720033-first-electric-christmas-tree-lights — Guinness World Records: Johnson tree; reported by the Detroit Post & Tribune on 22 Dec 1882; rotating base, coloured sets.
3. https://www.energy.gov/node/997476 — US Department of Energy explainer on holiday lights: series wiring and open circuit, shunt definition and coated-wire shunt in incandescent bulbs, LED electron-hole photon, 70% less energy.

## 2026-12-26 — Why open-source software matters

(All opened/checked 2026-12-09 unless noted.)

1. https://opensource.org/osd — Open Source Definition, version 1.9 (last modified 2007-03-22): ten criteria.
2. https://www.cs.cmu.edu/~awb/linux.history.html — Archive of Linus Torvalds' 25 Aug 1991 comp.os.minix post ('just a hobby').
3. https://www.kernel.org/category/about.html — kernel.org About: Linux Kernel Organization (2002), Linux Foundation management, 'What is Linux'.
4. https://git-scm.com/book/en/v2/Getting-Started-A-Short-History-of-Git — Pro Git: kernel patches 1991-2002, BitKeeper 2002, 2005 breakdown led to Git.
5. https://git-scm.com/about — git-scm: Git is released under GNU GPL v2 (an open source licence).
6. https://docs.python.org/3/license.html — Python docs: 'All Python releases are Open Source'.
7. https://opensource.org/license/python-2-0 — OSI page for the Python License, Version 2.
8. https://docs.python.org/3/faq/general.html — Python FAQ: posted to USENET in February 1991.

## 2026-12-27 — How cloud computing works

(All opened/checked 2026-12-09 unless noted.)

1. https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-145.pdf — NIST SP 800-145 PDF: five characteristics (on-demand self-service, resource pooling, rapid elasticity, measured service), footnote on pay-per-use. Text decoded locally from the PDF.
2. https://csrc.nist.gov/pubs/sp/800/145/final — NIST CSRC page: abstract (five essential characteristics, three service models, four deployment models), published September 2011.

## 2026-12-28 — What makes a good software engineer?

(All opened/checked 2026-12-09 unless noted.)

1. https://google.github.io/eng-practices/review/reviewer/standard.html — Google Engineering Practices, 'The Standard of Code Review': purpose is improving overall code health over time.
2. https://google.github.io/eng-practices/review/reviewer/looking-for.html — Google Engineering Practices, 'What to look for in a code review': design, functionality, complexity, tests, naming, comments, style.

## 2026-12-29 — Why learning to code is valuable

(All opened/checked 2026-12-09 unless noted.)

1. https://docs.python.org/3/tutorial/controlflow.html — Python tutorial 4.3 range(): range(5) prints 0..4; end point never part of the sequence.
2. https://devfoundyacadamy.is-cool.dev/ — Live Academy site (rendered 2026-12-09): 'Free, practical technology education from DevFoundy'; runnable code exercises in the browser; every course ends with a capstone project.

## 2026-12-30 — Learn technology with DevFoundy Academy

(All opened/checked 2026-12-09 unless noted.)

1. https://devfoundyacadamy.is-cool.dev/#/ — Live home page, rendered with a browser 2026-12-09: static HTML contains no counts; rendered page states '54 PUBLISHED COURSES', '1040 LESSONS WITH EXERCISES', '713 h', '6 SCHOOLS', 'See all 73 courses, including 19 in development', pathways 01-09, 'Free and open to everyone', ABOUT: 'not an accredited institution... certificates are completion records'. Counts come from src/data/catalog.generated.js (54 published, 19 draft = 73).
2. https://devfoundyacadamy.is-cool.dev/#/about — Live About page rendered 2026-12-09: 'Today the Academy has 54 published courses. Another 19 are planned'; certificates self-issued, not accredited; code runs in browser via Pyodide/SQLite WASM; no trackers; Academy is open source.
3. docs/BRAND_GUIDELINES.md (repo) — 'Who DevFoundy is' owner-supplied copy: independent technology and education initiative; Academy covering technology, programming, AI, education and learning design.
4. docs/VIDEO_FORMULA.md (repo) — Allowed copy: Ideas deserve to become reality. / Build. Learn. Innovate. / Technology with purpose. / Education without barriers.

## 2026-12-31 — Keep building in 2027

(All opened/checked 2026-12-09 unless noted.)

1. docs/BRAND_GUIDELINES.md (repo) — Owner-supplied 'Who DevFoundy is' and Copy list (lines 5-12 and 68-75).
2. docs/VIDEO_FORMULA.md (repo) — Copy list and beat structure of the original film.
3. production/content/calendar.json (repo) — 31 videos listed for December 2026; topics used for the montage.

