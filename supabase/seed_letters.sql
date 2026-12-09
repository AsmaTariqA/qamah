-- =====================================================================
-- Qamah: seed stranger letters (25 letters)
--
-- Run in the Supabase SQL editor AFTER schema.sql. Safe to rerun: a letter
-- is only inserted if a seed with exactly the same text isn't there yet.
--
-- How these get served: receive_stranger_letter() gives each person ONE
-- random approved letter, once, from Day 8 of Ramadan onward (and at Eid
-- and after). So every letter here is written to make sense any time from
-- week two through Shawwal.
--
-- Seeds go in as status 'approved', is_seed true, source 'seed', with no
-- author. The hold_risky_letter() trigger skips seeds, so they stay approved.
--
-- To remove only these later:
--   delete from public.stranger_letters where is_seed and source = 'seed';
-- (deliveries pointing at them are removed by the cascade.)
-- =====================================================================

insert into public.stranger_letters (author_id, body, status, is_seed, source)
select null, v.body, 'approved', true, 'seed'
from (values
  ($seed$Assalamu alaikum, whoever you are.

I don't know what your Ramadan looks like right now. Mine started strong and then life happened, the way it always does. If you're in the part where the excitement has worn off and it all just feels like effort, I want you to know that effort is the point. Allah sees the tired version of you too, and He's not waiting for the energetic one to come back before He accepts anything.

Make one small du'a for me tonight. I made one for you before I wrote this.$seed$),
  ($seed$To the person reading this,

I almost didn't write anything because I thought, who am I to give advice? I've missed more Taraweeh than I've prayed this year. But maybe that's exactly why I should write. You don't have to have it all together to keep going. You just have to not stop completely.

Two rak'ahs is still prayer. One page is still Qur'an. Keep the door open.$seed$),
  ($seed$Salaam,

I'm writing this at suhoor with cold tea and half my eyes open. I'm a nurse and my shifts don't care that it's Ramadan. Some days my "worship" is just keeping my patience with a difficult patient while I'm hungry. I've had to learn that this counts.

Whatever your days are full of right now, I hope you find a way to see them as part of your Ramadan too, not something that's taking it away from you.$seed$),
  ($seed$Dear stranger,

This is my first Ramadan as a Muslim. Everyone around me knows the words and the routines and I'm still looking things up on my phone between prayers. Some days I feel like a guest in my own faith.

If you're also new, or you feel new again after a long time away, you're not behind. There's no line to stand at the back of. You came, and that matters. May Allah make it easy for both of us.$seed$),
  ($seed$Assalamu alaikum,

I lost my father last year, and this is my first Ramadan without him at the iftar table. I'm telling you this because if you're carrying something heavy this month, I want you to know it's alright to fast and grieve at the same time. You don't have to be cheerful to be sincere.

Say a du'a for my father if you can. I'll keep whoever you've lost in mine.$seed$),
  ($seed$Hi,

I'm a mum of three small children and I haven't had a quiet moment of worship since the first night. My Qur'an goals are gathering dust. What I have done is wake up for every suhoor, cut fruit for everyone, and remind little ones to say Bismillah.

I'm slowly accepting that this is my ibadah for this season of life. If you're in a busy season too, be gentle with yourself. Your Lord knows exactly how full your hands are.$seed$),
  ($seed$Salaam friend,

The Prophet ﷺ said the most beloved deeds to Allah are the ones done consistently, even if they are small. I've been holding onto that this week.

I stopped trying to do everything. Now I do a few small things every day and I actually keep them. It feels less impressive and more real. Maybe that's what you need too: not a bigger plan, a smaller one you can actually live with.$seed$),
  ($seed$To whoever opens this,

I am writing from a hospital bed. I can't fast this year, and at first I felt like Ramadan was happening to everyone except me. Then someone reminded me that Allah wrote the reward for the person who intended to fast and couldn't.

If you can't do what you hoped to this month, for any reason, your intention is not wasted. Rest if you need to. It is also obedience.$seed$),
  ($seed$Assalamu alaikum,

I'm a student with exams in the middle of Ramadan, and I've been trying to tell myself I'll "catch up" on worship after they're done. But I've realised Ramadan won't wait for my timetable.

So now I say dhikr while I walk between classes, and I listen to Qur'an on the bus. It's not perfect. But it means Ramadan is in my day, not just in my plans. I hope something small like that works for you too.$seed$),
  ($seed$Dear you,

Some nights I've prayed with real focus and felt close to Allah. Other nights I've stood there thinking about what's for iftar tomorrow. Both kinds of nights are mine. I'm learning not to throw away the whole month because of the distracted ones.

Come back to the prayer mat tonight, however your heart is. He knows what you meant to bring.$seed$),
  ($seed$Salaam,

I made a big plan for this Ramadan and I've already had to change most of it. I used to think changing the plan meant I had failed. Now I think it means I'm paying attention.

If your plan isn't working, make it lighter. A smaller goal you keep is worth more than a big one you abandon. That's not giving up, that's choosing to stay.$seed$),
  ($seed$Assalamu alaikum, stranger.

I work nights in a warehouse. I break my fast with a date and a bottle of water in a break room, mostly alone. I used to feel sorry for myself about it. This year I started making du'a for everyone else breaking their fast alone at that same minute, all over the world.

So, if you're eating alone tonight: you're in someone's du'a. You're not as alone as it feels.$seed$),
  ($seed$To the person reading,

I'm a grandmother. I have fasted many Ramadans, and I want to tell you something I wish I'd known when I was young: no two Ramadans are the same, and none of them are meant to be perfect. Some years you will cry in sujood. Some years you will just get through. Allah accepts from both.

Keep going, my dear. The month is kind to those who stay.$seed$),
  ($seed$Salaam,

I'm not fasting right now because of my period, and every year I feel a bit left out during these days. This year I'm trying something different: more du'a, more dhikr, cooking iftar for my family with the intention of reward.

If you're in a stretch where you can't do the "visible" acts of Ramadan, you are still in Ramadan. Your worship is just quieter for a while.$seed$),
  ($seed$Dear stranger,

I'm not good with words, so I'll keep it simple. I'm proud of you for still being here. For opening this app. For trying, even on the days it was hard.

Allah says He does not burden a soul beyond what it can bear. Whatever you're carrying right now, He knew you could hold it. And He's holding you while you do.$seed$),
  ($seed$Assalamu alaikum,

I struggled with praying on time for years. This Ramadan I promised myself just one thing: pray Fajr. Not every prayer perfectly. Just that one. Some mornings I barely made it, but I made it.

I'm telling you because maybe you're trying to fix everything at once. Pick one thing. Hold it gently. Let the rest come later, in sha Allah.$seed$),
  ($seed$Salaam,

I have anxiety, and Ramadan sometimes makes it louder: less sleep, less food, more expectations. I've had days where all I could do was say "Ya Allah" over and over because I couldn't find any other words.

I hope you know that counts. Allah doesn't need eloquence. He hears the people who can only manage His name.$seed$),
  ($seed$To you, wherever you are,

I'm writing this after an argument with my family at iftar. I felt so ashamed, like I'd ruined my fast with my temper. Then I went and apologised, and it felt like the most Ramadan thing I'd done all week.

If you've slipped up with someone this month, it's not too late. Saying sorry while you're fasting is its own kind of worship.$seed$),
  ($seed$Assalamu alaikum,

I'm a convert and my family isn't Muslim. They don't understand why I'm not eating, and I break my fast in my room most nights. It can be lonely.

But I've found that Ramadan is very personal. It's between you and Allah first. If no one around you sees what you're doing this month, He sees all of it. You are not invisible to the One who matters most.$seed$),
  ($seed$Dear stranger,

I've had a very quiet Ramadan. No big spiritual highs, no tears in Taraweeh, just ordinary days of fasting and praying and going to work. I worried something was wrong with me.

Then I remembered: the fast itself is the worship. Showing up every day, hungry and steady, is enough. If your Ramadan feels plain, it might be more beautiful than you realise.$seed$),
  ($seed$Salaam,

I keep thinking about the hadith that whoever fasts Ramadan with faith and hoping for reward will have their past sins forgiven. It made me realise this month is a gift being handed to me, not a test I'm trying to pass.

Receive it, friend. Don't spend the whole month grading yourself. Just take what Allah is giving.$seed$),
  ($seed$Assalamu alaikum,

Whatever day it is as you read this, I want to remind you that the last ten nights are coming or already here, and one of them is better than a thousand months. You don't need to have had a strong start to have a strong finish.

And if Ramadan has already ended for you, the door He opened doesn't close with it. Keep one small thing going. That's how the month stays with you.$seed$),
  ($seed$To the person reading this,

After last Ramadan, I lost almost everything I'd built within two weeks. The Qur'an went back on the shelf. I felt like a hypocrite. This year I'm trying to carry just one habit past Eid, and I'm making it so small I can't talk myself out of it.

If you're reading this after Ramadan: it isn't over. What you did still counts, and what you keep from it can be small. Small and steady is still a way back to Him.$seed$),
  ($seed$Dear you,

Eid is either coming or already gone by the time you read this. Either way, I hope you are proud of what you did this month, not because it was perfect but because it was yours. You turned toward Allah again and again, even when it was hard.

Take that with you. Whatever comes next, you already know the way back.$seed$),
  ($seed$Assalamu alaikum,

I don't know your name, your story or your city. But right now I'm making du'a that Allah makes the rest of this month easier for you than the beginning was. That He fills the gaps in your worship with His mercy. That He lets you finish with a softer heart than you started with.

Ameen. Please say one for me too.$seed$)
) as v(body)
where not exists (
  select 1 from public.stranger_letters s
  where s.is_seed and s.body = v.body
);

-- Check: should show 25 (or more if you've added your own seeds).
select count(*) as approved_seed_letters
from public.stranger_letters
where is_seed and status = 'approved';
