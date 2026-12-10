# Carousel 02 sources: How the internet actually works

Id: dec26-02-how-the-internet-works. Checked against carousel.json and caption.md. URLs were checked to resolve (HTTP 200) unless noted; where a publisher blocks automated fetch it is stated. Wikipedia is used only for background or where no standards body or vendor page fits.

| Slide | Claim | Verdict | Source |
|---|---|---|---|
| 2 | Computers find each other by IP address. | Verified | https://www.rfc-editor.org/rfc/rfc791 ; https://developer.mozilla.org/en-US/docs/Glossary/IP_Address |
| 2, caption | DNS looks up the IP address for a domain name ("the internet's phone book"). | Verified (common analogy) | https://www.rfc-editor.org/rfc/rfc1034 ; https://developer.mozilla.org/en-US/docs/Glossary/DNS |
| 2 | 192.0.2.1 is an example IP address. | Verified (reserved documentation range 192.0.2.0/24) | https://www.rfc-editor.org/rfc/rfc5737 |
| 3, caption | Browser sends a request; the server sends back a response. | Verified | https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview ; https://www.rfc-editor.org/rfc/rfc9110 |
| 3 | A server is a computer that stores a site. | Verified, simplified (a server can also mean the software) | https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_web_server |
| 4, caption | Data is split into packets, each carrying part of the data plus its destination. | Verified | https://www.rfc-editor.org/rfc/rfc791 ; https://developer.mozilla.org/en-US/docs/Glossary/Packet |
| 4, 5 | Packets of one file can take different routes; the file is rebuilt at the end. | Verified (IP is connectionless; reassembly by TCP) | https://www.rfc-editor.org/rfc/rfc791 ; https://www.rfc-editor.org/rfc/rfc9293 |
| 5, caption | Each router forwards a packet towards its destination. | Verified | https://www.rfc-editor.org/rfc/rfc1812 |
| 6 | HTTPS: browser and server talk over an encrypted link. | Verified | https://developer.mozilla.org/en-US/docs/Glossary/HTTPS |
| 6 | Domain name is a readable name such as example.com. | Verified | https://developer.mozilla.org/en-US/docs/Glossary/Domain_name |
| caption | The response comes back as packets too. | Verified | https://www.rfc-editor.org/rfc/rfc791 |
| 7 | Link in bio / Academy URL. | Promo: check live site | https://devfoundyacadamy.is-cool.dev/ |

## Flags
- Slide 3 "A server is a computer that stores a site": simplified, fine for beginners. No inaccuracies found. Note: the slide-5 flow (You, Router, ISP, Networks, Server) is a schematic, not a literal path.
