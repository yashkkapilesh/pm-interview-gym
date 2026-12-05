# Record a terminal demo with vhs (https://github.com/charmbracelet/vhs):
#   vhs docs/demo.tape
Output docs/demo.gif
Set FontSize 15
Set Width 1200
Set Height 820
Set TypingSpeed 40ms

Type "npx pm-interview-gym ask --type product-sense"
Enter
Sleep 3s
Type "clear && npx pm-interview-gym demo"
Enter
Sleep 5s
Type "npx pm-interview-gym demo --card card.svg --badge --summary"
Enter
Sleep 3s
