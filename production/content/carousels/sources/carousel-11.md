# Carousel 11 sources: Understanding algorithms

Id: dec26-11-understanding-algorithms. Checked against carousel.json and caption.md. URLs were checked to resolve (HTTP 200) unless noted; where a publisher blocks automated fetch it is stated. Wikipedia is used only for background or where no standards body or vendor page fits.

| Slide | Claim | Verdict | Source |
|---|---|---|---|
| 2 | An algorithm is clear steps toward a goal; code finds the largest number in a list. | Verified | https://xlinux.nist.gov/dads/HTML/algorithm.html |
| 3 | Linear search checks items one by one; works on any list. | Verified | https://xlinux.nist.gov/dads/HTML/linearSearch.html |
| 4, caption | Binary search on a sorted list: check the middle, discard the half that cannot hold the target. | Verified | https://xlinux.nist.gov/dads/HTML/binarySearch.html ; https://algs4.cs.princeton.edu/11model/ |
| 5, caption | Binary search finds one item among a million sorted items in at most 20 comparisons. | Verified (worst case floor(log2 n)+1 = 20 for n = 1,000,000; 2^20 = 1,048,576) | https://en.wikipedia.org/wiki/Binary_search ; https://algs4.cs.princeton.edu/11model/ |
| 6 | Bubble sort swaps neighbours that are out of order; simple but slow on long lists. | Verified (O(n^2)) | https://xlinux.nist.gov/dads/HTML/bubblesort.html |
| caption | Prep for coding interviews framing. | Editorial advice (no factual source needed) | (none) |
| 7 | Algorithms and Data Structures is a free course. | Promo: check live site | https://devfoundyacadamy.is-cool.dev/ |

## Flags
- Slide 5 is correct only because the list is sorted; the slide says so ("sorted"). Keep that word. Caption "a million items need at most 20 checks" omits "sorted" in the same sentence: it is preceded by "halves a sorted list", acceptable.
