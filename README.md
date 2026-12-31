# ගම වටේ (Gama Wate)

A 3D open-world game set in a small Sri Lankan coastal village, in Sinhala or English. It runs in the browser on a computer or a phone, with nothing to install.

The village is called Ranwella (රන්වැල්ල). A diesel train stops at its station all day.

Drive a three-wheeler, bus, lorry, tractor, car, motorbike or bicycle, carry passengers with the DropMe app on your phone, walk the beach, play cricket, two-a-side beach volleyball (with a short lesson, a cup and slow-motion replays), race three-wheelers through the village, play carrom and Omi, and sit down for a tea at the wadiya.

The game asks for your name and everyone in the village uses it. The story has 15 chapters, and the last one is your choice: it ends well or badly, depending on how you have lived, and there are 11 smaller village jobs, one of them about Grandpa's old three-wheeler. Take them in your own time: people with something for you have a **!** over their heads.

Choose how you look: eight faces for a man or a woman, then the eyes, eyebrows, nose, mouth and chin, skin, hair, beard, glasses, clothes and hats. The face stays the same whatever else you change. You can change it any time from the pause menu.

Look after Grandpa's old garden by the paddy field and grow okra, chillies, tomatoes, brinjal and pumpkins. Fish from the jetty or at the lake. Sell what you grow and catch, or give it to friends.

Get to know the people of the village. Talk to them, bring them presents they like and take them out for tea, a walk on the beach or the sunset. With four of them it can grow into love, and one day a wedding by the sea.

Save up to build a house by the sea in five stages, buy vehicles (or steal them), and put money into village businesses that pay you every morning. Look after your health, too. The village hospital has a reception, a doctor's room and a ward: the doctor listens to your chest, the nurse dresses the wound or puts you on a drip, and if you faint you wake up in bed there.

The weather changes by itself: sun, clouds, morning mist, showers and storms. The streets get wet, people open umbrellas, fish bite faster, and sometimes a rainbow follows. A full day and night takes 12 minutes.

Put your hand out at a bus stop to ride the bus: pay the conductor, find a seat, ring the bell for your stop. The timekeeper at the bus stand pays for driving a shift on the town, coast or night route.

Ranwella Cup is the cricket game, on a large ground of its own off the lake road. It can be played as a friendly (caught after one bounce is out) or with international rules (no-balls, free hits, leg before wicket), 1, 2 or 5 overs a side. In both, a ball over the rope is six, a ball that bounces first is four, and a ball past the yellow lines is a wide: one run and an extra ball. The batter picks a real stroke from the button, the aim and where the ball lands: drives, back-foot punch, cut, pull, sweep, slog sweep, reverse sweep, flick, glance, late cut, scoop and blocks. Press the hard hit early to step out to the bowler; miss it and you can be stumped. Three bowlers take turns with their own actions (fast, slinging round-arm and spin), and you can bowl all of them. Strokes and actions are in `js/strokes.js`.

You can live well or badly. Punch, rob a shop, take a vehicle that is not yours or drive on after an accident, and people call the police: up to three stars, officers on foot and in vans, an arrest, and a choice between a fine, a night in the cell or a bribe. Or help the hurt, hand in a lost purse, catch a thief and pay back what you took. Accidents go by weight, speed and angle: metal crumples, windscreens crack, glass and pieces fly, parked cars and traffic are pushed aside, motorbikes fall and riders are thrown off. The Emergency app on the phone calls the ambulance (1990), which takes the badly hurt to the hospital on a stretcher, and you too; the police (119), to own up to an accident; and a mechanic. If the player is to blame, the driver gets out and is not friendly about it: people shout, want money, bargain, push, take sides, call the police or call their friends for a fight, partly in short film scenes with recorded Sinhala lines. At the police station the officer says what was done, and the fine lists it. Traffic parks along the roads and in yards, not only in marked bays. The code is in `js/law.js`, `js/street.js`, `js/patrol.js`, `js/station.js`, `js/damage.js`, `js/crash.js`, `js/quarrel.js` and `js/parking.js`.

From 1 to 26 December there is a Christmas tree on the beach, with Santa and his three-wheeler and carols. From 27 December to 6 January it is New Year: the year in lights, balloons, party hats and Uncle Fireworks. Both have 12 lost presents to find, something sweet to eat, crackers, and fireworks at 8 pm and midnight. To see it at another time, add `?season=xmas` or `?season=newyear` to the address, or `?season=off` to hide it.

The village has 29 open shops of 14 kinds. Walk up to a counter to buy food, medicine or presents, get a haircut, try on clothes, sell the harvest, carry parcels for the post office, or work behind the counter. Shutters come down at night. Each kind of shop is drawn in `js/shopfront.js`, and what can be done there is in `js/shops.js`.

The paint shop (තීන්ත මඩුව) stands on the north side of the village. Drive into the booth and stop: pick one of 12 colours (and a hood for three-wheelers), and the painter sprays it, takes the dents out and the police lose interest, unless they are watching. A stolen vehicle without new paint is recognised after two seconds. Painted vehicles can be registered in your name there, also those pulled out of the traffic. One person can have two vehicles; grandpa's three-wheeler and the bicycle do not count. Sell one in My life or at the shop to make room. The rules are in `js/papers.js`.

The Ranwella Bank stands beside the village shops. Open an account at the counter, put money in and take it out, lock some away for a better rate, and use the card at any of the four cash machines. The manager gives loans: you sign the paper, an instalment leaves the account every morning, and after three missed payments the bank takes back a vehicle. Paying on time builds trust, and trust opens bigger loans. You can also work a shift behind the counter. The rules are in `js/ledger.js`.

Carry up to 20 things in the bag: water, food, medicine, a torch and batteries. Shops ask whether you want something now or in the bag. Empty bottles are filled again at the clay water pots by the road. The torch runs on batteries, which last about one night. The bag is in `js/bag.js`.

## The phone and DropMe

Press **C** to take out your phone. It shows the map, your life, your bank account, your bag and your open objectives, and it has **DropMe**, the ride app of the village.

- **Drive.** Nobody waves at you while you are offline, so driving is just driving. Go online in a three-wheeler, motorbike, car or van of your own and the phone rings when somebody wants a ride: who, from where, to where and for how much. Accept with **Y** or decline with **N** within 15 seconds. DropMe keeps 10 % of the fare, passengers give you stars, and 5 rides in a day bring a bonus. No hires in a stolen vehicle, during a mission or with the police behind you.
- **Get a ride.** Choose a place and a three-wheeler, motorbike or car. The driver comes to you, you get in, look around on the way, get out early or skip the trip, then pay in cash and rate the driver.

The 3-minute challenge has passengers on every corner, as before.

## Controls

| | Computer | Phone |
|---|---|---|
| Move or drive | W A S D | Left thumb |
| Steer by tilting | | Turn on “Tilt the phone to steer” in the pause menu, then hold the left thumb down to go |
| Look around | Move the mouse (its speed is in the pause menu; Esc gives the pointer back) | Drag on the right side |
| Get in, get out, talk | E | Yellow button |
| Horn, jump | Space | Blue button |
| Fishing: cast, hook, reel in (hold) | Space or E | Yellow button |
| Run | Shift | Push the stick all the way |
| Punch | F | Red button |
| Hat on or off | H | Button in the pause menu |
| Bag | B | Bag button |
| Phone | C | Phone button |
| A DropMe hire: accept, decline | Y, N | Buttons on the card |
| Torch on or off | Q | Torch button, after dark |
| Map | M | Tap the round map |
| My life: jobs, friends, farm and fishing, house, vehicles, businesses | L | House button |
| Open or close the objectives box | J | Tap its title |
| Track or untrack a job | T | Button in the box |

## Counting how it is played

[js/stats.js](js/stats.js) can send a few events to PostHog: visits, missions started, failed, left and finished, matches and pastimes, frames a second, and errors. The project's public key is `KEY` at its top (without one, nothing is sent), and `HOST` must be the region of that project. Players are asked first, can change their answer in the pause menu, and are never sent by name. Playing from your own computer or home network is not counted. [privacy.html](privacy.html) explains it to players.

## Run it on your own computer

Install [Node.js](https://nodejs.org), then in this folder:

```
npm start
```

Open http://localhost:5173. There is nothing to build: the site is `index.html` with the `js`, `css` and `voice` folders.

See [CREDITS.md](CREDITS.md) for the voices, fonts and engine.
