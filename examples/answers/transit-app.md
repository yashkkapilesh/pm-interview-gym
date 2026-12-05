---
question: ps-transit-app
seconds: 405
---
Before I start, can I check two things? Is the goal more riders, or happier existing riders? And is the city open to changes beyond the app, like stop signage? I'll assume the goal is to grow weekday ridership and that we only own the app.

I'll go through it in four parts: users, their problems, solutions, and how we pick one.

## Users

There are three groups of riders I can think of:

- Daily commuters who take the same route twice a day.
- Occasional riders, like students or visitors, who don't know the network.
- Riders with access needs, such as wheelchair users or parents with buggies.

I'd focus on daily commuters first. They are the biggest group, they decide whether to keep riding or buy a car, and a 2.1 star rating mostly comes from people who use the app every day.

## Problems

Imagine Dana, who takes the 14 bus at 7:40 to get to work. Her worst moment is standing at the stop in the rain not knowing if the bus is late or already gone. The second pain is the transfer: if her bus is late she misses the tram and loses fifteen minutes. The third is paying, because she still has to find coins or top up a card at a machine.

## Solutions

First, real-time arrival times that are honest, with a clear "no live data" state instead of a fake schedule. Second, a transfer alert that tells Dana when to run and when she has missed it, with the next option. Third, a saved commute on the home screen so she sees her bus in one glance without searching. Fourth, mobile tickets.

I'd start with real-time arrivals plus the saved commute. Mobile ticketing is valuable but it needs a payment partner and fare rules from the city, so it would take months, and the arrival problem is the one people complain about most.

## How we pick

Real-time data is the riskiest part, because the bus trackers may be unreliable. Instead of building everything, I'd run a pilot on two busy routes and check the trackers before promising live times citywide. The downside is that riders on other routes wait longer for the feature, but shipping wrong arrival times would hurt trust more than shipping late. I would not build trip planning for visitors in version one; existing map apps already do that well enough.

To recap: focus on daily commuters, fix the "is my bus coming" moment with honest real-time arrivals and a saved commute, pilot it on two routes, and leave ticketing for the next phase.
