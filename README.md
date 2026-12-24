# ගම වටේ (Gama Wate)

A 3D open-world game set in a small Sri Lankan coastal village, in Sinhala or English. It runs in the browser on a computer or a phone, with nothing to install.

The village is called Ranwella (රන්වැල්ල). A diesel train stops at its station all day.

Drive a three-wheeler, bus, lorry, tractor, car, motorbike or bicycle, carry passengers, walk the beach, play cricket, two-a-side beach volleyball (with a short lesson, a cup and slow-motion replays), race three-wheelers through the village, play carrom and Omi, and sit down for a tea at the wadiya.

The game asks for your name and everyone in the village uses it. The story has 14 chapters, and there are 11 smaller village jobs, one of them about Grandpa's old three-wheeler. Take them in your own time: people with something for you have a **!** over their heads.

Choose how you look: skin, hair, beard, glasses, clothes and hats. You can change it any time from the pause menu.

Look after Grandpa's old garden by the paddy field and grow okra, chillies, tomatoes, brinjal and pumpkins. Fish from the jetty or at the lake. Sell what you grow and catch, or give it to friends.

Get to know the people of the village. Talk to them, bring them presents they like and take them out for tea, a walk on the beach or the sunset. With four of them it can grow into love, and one day a wedding by the sea.

Save up to build a house by the sea in five stages, buy or rent vehicles, and put money into village businesses that pay you every morning. Look after your health, too. The village hospital has a reception, a doctor's room and a ward: the doctor listens to your chest, the nurse dresses the wound or puts you on a drip, and if you faint you wake up in bed there.

The weather changes by itself: sun, clouds, morning mist, showers and storms. The streets get wet, people open umbrellas, fish bite faster, and sometimes a rainbow follows. A full day and night takes 12 minutes.

Put your hand out at a bus stop to ride the bus: pay the conductor, find a seat, ring the bell for your stop. The timekeeper at the bus stand pays for driving a shift on the town, coast or night route.

Cricket can be played with village rules (one-tip-one-hand, over the garden wall is out, the dog may run off with the ball) or international rules (wides, no-balls, leg before wicket), 1, 2 or 5 overs a side.

From 1 December to 6 January there is a Christmas tree on the beach, with Santa and his three-wheeler, 12 lost presents to find, cake, crackers, carols, and fireworks at 8 pm and midnight. To see it at another time, add `?season=xmas` or `?season=newyear` to the address, or `?season=off` to hide it.

The village has 29 open shops of 14 kinds. Walk up to a counter to buy food, medicine or presents, get a haircut, try on clothes, sell the harvest, carry parcels for the post office, or work behind the counter. Shutters come down at night. Each kind of shop is drawn in `js/shopfront.js`, and what can be done there is in `js/shops.js`.

## Controls

| | Computer | Phone |
|---|---|---|
| Move or drive | W A S D | Left thumb |
| Steer by tilting | | Turn on “Tilt the phone to steer” in the pause menu, then hold the left thumb down to go |
| Look around | Drag the mouse | Drag on the right side |
| Get in, get out, talk | E | Yellow button |
| Horn, jump | Space | Blue button |
| Fishing: cast, hook, reel in (hold) | Space or E | Yellow button |
| Run | Shift | Push the stick all the way |
| Hat on or off | H | Button in the pause menu |
| Map | M | Tap the round map |
| My life: jobs, friends, farm and fishing, house, vehicles, businesses | L | House button |
| Open or close the objectives box | J | Tap its title |
| Track or untrack a job | T | Button in the box |

## Run it on your own computer

Install [Node.js](https://nodejs.org), then in this folder:

```
npm start
```

Open http://localhost:5173. There is nothing to build: the site is `index.html` with the `js`, `css` and `voice` folders.

See [CREDITS.md](CREDITS.md) for the voices, fonts and engine.
