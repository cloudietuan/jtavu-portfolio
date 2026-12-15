// Everything here comes from John's public LinkedIn (linkedin.com/in/jtavu,
// read 12 November 2026) or from what was already on the site. Nothing is
// invented. Contact details from LinkedIn (such as work emails) are left out.
import {MARKETING_ONLY} from './siteConfig.js';

// The best parts, shown first.
export const highlights=[
 {title:'ISEF Finalist',line:'Made it to Regeneron ISEF in 2026 after placing first in Arizona with a solar panel tracking system.',tone:'sun',link:{label:'See my research tool',href:'#project-oncosync'}},
 {title:'Eight years in a family business',line:'Brand and operations for my family’s six-person nail salon in Mesa, Arizona, since 2018.',tone:'red',link:{label:'Sunset Nails',href:'#project-sunset'}},
 {title:'Co-founder, Bayu Consulting',line:'Helping local businesses get found online, from strategy to the client call.',tone:'sky',link:{label:'Visit the site',href:'https://bayuconsulting.lovable.app/'}},
 {title:'Golden Summit Career Day',line:'Helped run a career day for 200+ students with 15+ professionals from places like Honeywell, Vanguard and ASU.',tone:'paper',link:{label:'See the event',href:'#/a/golden-summit-career-day'}},
];

// What John can do for someone, each backed by real work.
export const offersAll=[
 {title:'Brand and websites',line:'A clear look and a site that makes customers want to walk in. I’ve built both for my family’s salon since 2018.',proof:['Sunset Nails','Bayu Consulting','JTAVU Apparel']},
 {title:'Content and social',line:'Graphics, recaps and brand content that people stop scrolling for, from game days to creative tools.',proof:['@gcamensvolleyball','SCRL','Cal Baseball','AAA Media']},
 {title:'Outreach and partnerships',line:'I reach out to the creators, brands and professionals a project needs, and I keep the conversation going.',proof:['Paletté','Golden Summit','Bayu Consulting']},
];

// LinkedIn, grouped into sections of work. Everything John has done; the site
// shows `experience` below, which MARKETING_ONLY trims to the marketing work.
export const experienceAll=[
 {title:'Now at Berkeley',burst:'NEW!',items:[
  {name:'Bayu Consulting',role:'Co-Founder',when:'Sep 2026 to now',line:'Lead strategy and client relations, marketing local businesses and improving their online presence.',links:[{label:'Website',href:'https://bayuconsulting.lovable.app/'},{label:'Instagram',href:'https://www.instagram.com/bayu.consulting/'}]},
  {name:'Paletté',role:'Growth Intern',when:'Oct 2026 to now',line:'Outreach and partnerships to grow Paletté’s network of creators and brand partners. Brands and creators: reach me for partnerships.',links:[{label:'john.vu@team.paletteboutiques.com',href:'mailto:john.vu@team.paletteboutiques.com'}]},
  {name:'UX@Berkeley',role:'UX Engineer',when:'Sep 2026 to now',line:'Designed and built the live FAST at Berkeley site for the club’s client, FAST@Berkeley.',links:[{label:'fast-berkeley.vercel.app',href:'https://fast-berkeley.vercel.app/'}]},
  {name:'Asian American Association',role:'Media Committee',when:'Sep 2026 to now',line:'Content with the AAA media team, including the reality show Class of Feelings.'},
  {name:'Cal Baseball',role:'Media Team Intern',when:'Fall 2026',line:'Content with the Cal baseball media team.'},
  {name:'SCRL',role:'Brand Ambassador',when:'Oct 2026 to now',line:'Brand content that shows new users what SCRL’s creative tools can do.'},
 ]},
 {title:'Business',burst:'KA-CHING!',items:[
  {name:'Sunset Nails',role:'Brand and Operations Lead',when:'2018 to now',line:'Help run my family’s six-person salon in Mesa, Arizona, and build its brand and online presence.',url:'https://sunsetnails.shop',links:[{label:'Website',href:'https://sunsetnails.shop'},{label:'Case study',href:'#project-sunset'}]},
  {name:'Hinksey Labs',role:'Business Development Researcher',when:'Mar 2026',line:'Studied how the salon could bring in new customers and keep them, using an in-store survey, competitor benchmarking and Yelp reviews. The paper is being revised for The Hinksey Review.',links:[{label:'The salon it studied',href:'#project-sunset'}]},
 ]},
 {title:'Research and awards',burst:'WIN!',items:[
  {name:'Regeneron ISEF',role:'Finalist',when:'May 2026',badge:'FINALIST',line:'Made it to the world’s biggest high school science fair after taking first in Arizona. Our team’s solar tracker uses four small sensor panels to follow the sun in any direction, so panels stop losing energy to a fixed angle.',links:[{label:'Science Fair Club',href:'#project-science'}]},
  {name:'Arizona Science and Engineering Fair',role:'Three years, three awards',when:'2023 to 2025',badge:'3X',line:'One new build every year.',chips:['1st · solar panel tracker','3rd · autonomous solar car','2nd · keyboard that makes power from key presses']},
  {name:'Arizona State University',role:'Engineering Intern',when:'',badge:'LAB',line:'My autonomous solar car project led to an engineering internship at ASU.'},
  {name:'AP Research capstone',role:'Community health center proposal',when:'2024 to 2025',badge:'AP',line:'Compared community health programs in Rwanda, Brazil and Ethiopia, then designed a phased health center for Maryvale, Phoenix, with floor plans and a 3D model. Wrote a 5,000-word paper and defended it.',links:[{label:'See the project',href:'#project-maryvale'}]},
  {name:'We the People, Arizona',role:'Third place in the state',when:'Jan 2026',badge:'3RD',line:'AP Government team. Simulated congressional hearings on the U.S. Constitution.'},
  {name:'University of Arizona',role:'$40,000 scholarship',when:'2025',badge:'$40K',line:'Awarded for my science fair record.'},
 ]},
 {title:'Leadership and service',burst:'BAM!',items:[
  {name:'Golden Summit Career Day',role:'Lead organizer',when:'Nov 2025',badge:'200+',line:'A full-day career event for 200+ students, run by a five-student committee. We brought in 15+ professionals from places like Honeywell, Banner Health, Vanguard, AECOM and ASU, ran sessions across nine fields plus mock interviews, and collected feedback from 188 attendees.',video:{src:'/assets/golden-summit.mp4',poster:'/assets/golden-summit-poster.jpg',caption:'Golden Summit Career Day, November 2025.'},links:[{label:'Watch the recap',href:'#/a/golden-summit-career-day'}]},
  {name:'Science Fair Club',role:'Founder',when:'',badge:'400',line:'Started the club and grew it to 400 members, with a portal of templates, schedules and ISEF guidance.',links:[{label:'See the portal',href:'#project-science'}]},
  {name:'Business Club, GCA',role:'Co-founder',when:'2023 to 2024',line:'Co-founded the school’s business club.'},
  {name:'Hospital food outreach, Vietnam',role:'Volunteer',when:'2023 to 2025',badge:'90+ HRS',line:'Brought meals and supplies to hospital patients, and helped a program in Vinh for patients and orphaned children with autism. Started a documentary about the people these programs serve.'},
  {name:'Vietnamese International School',role:'English Tutor',when:'Summer 2025',line:'45 hours teaching English grammar and sentence structure to elementary students, often in their homes with their families.'},
  {name:'Junior Golf Success',role:'Junior Golf Instructor',when:'2025 to 2026',line:'Taught after-school golf to K to 6 students in Gilbert and Chandler, Arizona.'},
 ]},
 {title:'Off the clock',burst:'WOW!',items:[
  {name:'Volleyball',role:'Varsity captain and libero',when:'',badge:'C',line:'Captained GCA’s varsity team from the back row. I also run @gcamensvolleyball (graphics, recaps and spotlights, 30K peak profile views), coach youth and JV players, and now play intramurals at the RSF.',links:[{label:'Team Instagram',href:'https://www.instagram.com/gcamensvolleyball/'},{label:'Apparel I designed',href:'#project-apparel'}]},
  {name:'Redline',role:'Media and photography',when:'Fall 2026',line:'Shooting photos for Berkeley’s car media and events club, at events around Berkeley, San Francisco and San Jose.'},
  {name:'Advanced Vocal Ensemble',role:'Tenor section leader',when:'9th to 12th grade',badge:'♪',line:'Led the tenor section of an auditioned ensemble, teaching by singing side by side. We earned Superior with Distinction at multiple competitions, performed at Jazz MPA at NAU and went to festivals at Disney and in Hawaii. I also co-hosted the GCA Pops 2026 concert.',chips:['Superior with Distinction','Jazz MPA at NAU','Disney and Hawaii festivals'],video:{src:'/assets/choir-reel.mp4',poster:'/assets/choir-reel-poster.jpg',caption:'The Advanced Vocal Ensemble on stage.'},links:[{label:'Watch me sing',href:'#/a/advanced-vocal-ensemble'}]},
 ]},
];

// The homepage "Right now" line. Only things John is actually doing now.
export const nowStatusAll=['Building Bayu Consulting','Designing at UX@Berkeley','Growing Paletté’s creator network','Making content with AAA Media','Studying Economics & Data Science'];

// Marketing only (siteConfig.js): Bayu Consulting, Golden Summit, Sunset Nails
// and the FAST@Berkeley homepage at UX@Berkeley. Same facts, regrouped.
const pick=name=>experienceAll.flatMap(g=>g.items).find(it=>it.name===name);
export const MARKETING_GROUPS=[
 {title:'Marketing',burst:'KA-CHING!',items:['Bayu Consulting','Golden Summit Career Day','Sunset Nails']},
 {title:'UI and UX',burst:'NEW!',items:['UX@Berkeley']},
];
export const experience=MARKETING_ONLY
 ?MARKETING_GROUPS.map(g=>({title:g.title,burst:g.burst,items:g.items.map(pick)}))
 :experienceAll;
export const offers=MARKETING_ONLY?[
 {title:'Websites and UI',line:'Pages that look sharp and make sense on the first try. I design them and I build them.',proof:['Sunset Nails','Bayu Consulting','FAST@Berkeley']},
 {title:'Brand and marketing',line:'A look people remember and a reason to walk in. I’ve done it for my family’s salon since 2018.',proof:['Sunset Nails','JTAVU Apparel','Bayu Consulting']},
 {title:'Events and outreach',line:'I get the right people in the room. Golden Summit put 15+ professionals in front of 200+ students.',proof:['Golden Summit','Bayu Consulting']},
]:offersAll;
export const nowStatus=MARKETING_ONLY?['Building Bayu Consulting','Designing at UX@Berkeley','Helping run Sunset Nails','Studying Economics & Data Science']:nowStatusAll;
