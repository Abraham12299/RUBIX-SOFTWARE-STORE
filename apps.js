// Every app in the store. To add one, copy a block, change the words and put its file in the files folder.
// on: what each device gets. "file" is a download, "open" is a page, "none" says why it is not there yet. web:true puts the page first.
// The big apps have shots. The smaller ones have a group and one shot. locked:true is how an app starts; the admin page can lock or unlock any app after that.
const SITE='https://abraham12299.github.io/';
const PHONE=['Tap Download, then open the file.','If Android asks, allow your browser to install apps.','Tap Install, then Open.'];
const LAPTOP=['Click Download, then open the file.','Windows warns you that it does not know this app, because the app is new and not registered with Microsoft. If you downloaded it from this page, click More info, then Run anyway.','Follow the installer. The app opens from your desktop.'];
const APPS=[
{id:'link',name:'RUBIX LINK',icon:'img/link.svg',color:'blue',shots:['img/link-1.webp','img/link-2.webp'],
 line:'Join two phones on the same Wi-Fi or hotspot. Chat, send files and call without internet.',
 note:'Both phones need RUBIX LINK.',
 on:{
  iphone:{open:'link/',small:'Opens in Safari. Nothing to download.',how:'Save it to your Home Screen',steps:['Tap Open RUBIX LINK, in Safari.','Tap the Share button. It may be under the three dots.','Tap Add to Home Screen, then Add.','Open it from the Home Screen once while you have internet. After that it opens without internet.']},
  android:{file:'files/RUBIX-LINK.apk',small:'Version 1.0, 160 KB. Android 7 or newer.',how:'How to install',steps:PHONE},
  windows:{file:'files/RUBIX-LINK-Setup.exe',small:'Version 1.0, 300 KB. Windows 10 or 11. Needs a webcam.',how:'How to install',steps:LAPTOP}}},
{id:'relay',name:'RUBIX RELAY',icon:'img/relay.svg',color:'coral',tag:'Beta',shots:['img/relay-1.webp','img/relay-2.webp'],
 line:'Reach people nearby by Bluetooth or Wi-Fi. If someone is too far, the phones in between pass your message on.',
 note:'Works between Android phones and Windows laptops.',
 on:{
  android:{file:'files/RUBIX-RELAY.apk',small:'Version 1.1, 128 KB. Android 6 or newer.',how:'How to install',steps:['Tap Download, then open the file.','If Android asks, allow your browser to install apps.','Tap Install, then Open.','Say yes to Nearby devices, so Bluetooth can find people.']},
  windows:{file:'files/RUBIX-RELAY-Setup.exe',small:'Version 1.1, 28 MB. Windows 10 or 11.',how:'How to install',steps:['Click Download, then open the file.','Windows warns you that it does not know this app, because the app is new and not registered with Microsoft. If you downloaded it from this page, click More info, then Run anyway.','Follow the installer, then open RUBIX RELAY.','If it ever won\'t open: uninstall RUBIX RELAY, download it again from this page, and open it — that clears it most of the time.','If Windows Security or your antivirus removed it (new apps it does not recognise yet can get flagged), open Windows Security, go to Virus & threat protection, then Protection history, and choose Restore or Allow for RUBIX RELAY, then open it again.','Still stuck? Email abrahamsosu16@gmail.com and attach the file startup-error.txt from your RUBIX RELAY folder (press Windows key + R, type %APPDATA%\\RUBIX RELAY, press Enter).']},
  iphone:{none:'RUBIX RELAY is not on iPhone yet. Use RUBIX LINK for now.'}}},

{id:'move',group:'Games and sport',name:'RUBIX MOVE',shot:'img/move.webp',
 line:'Eight games you play with your body. Your camera is the controller.',
 on:{android:{file:'files/RUBIX-MOVE.apk',small:'15 MB. Android 7 or newer.',steps:PHONE},iphone:{open:'move/'},windows:{file:'files/RUBIX-MOVE-Setup.exe',small:'15 MB. Windows 10 or 11. Needs a webcam.',steps:LAPTOP}}},
{id:'rally',group:'Games and sport',name:'RUBIX RALLY',shot:'img/rally.webp',line:'Swipe to play tennis on Accra courts. Singles or doubles.',locked:true,uses:['Singles, doubles and practice','Play against friends','Lobs, drop shots and volleys by swipe']},
{id:'tennis',group:'Games and sport',name:'RUBIX TENNIS',shot:'img/tennis.webp',line:'Find hitting partners near you, join your community and score matches.',on:{android:{file:'files/RUBIX-TENNIS.apk',small:'110 KB. Android 7 or newer.',steps:PHONE},iphone:{open:'tennis/'},windows:{file:'files/RUBIX-TENNIS-Setup.exe',small:'340 KB. Windows 10 or 11. Needs internet.',steps:LAPTOP}}},
{id:'hoops',group:'Games and sport',name:'RUBIX HOOPS',shot:'img/hoops.webp',line:'Find basketball runs and book courts.',tag:'Demo',locked:true,uses:['Find runs near you','Book a court','Make your player profile']},
{id:'print',group:'Create, shop and worship',name:'RUBIX 3D PRINT SHOP',shot:'img/print.webp',line:'Design a shirt, then watch it get printed in a 3D studio.',on:{android:{file:'files/RUBIX-3D-PRINT-SHOP.apk',small:'2 MB. Android 7 or newer.',steps:PHONE},iphone:{open:'print/'},windows:{file:'files/RUBIX-3D-PRINT-SHOP-Setup.exe',small:'2 MB. Windows 10 or 11.',steps:LAPTOP}}},
{id:'motion',group:'Create, shop and worship',name:'RUBIX MOTION',shot:'img/motion.webp',line:'Turn a photo into a video. Camera moves are free, AI video needs your own key.',locked:true,uses:['Push in, pan or rise on any photo','AI video up to 15 seconds','Wide, tall or square']},
{id:'shop',group:'Create, shop and worship',name:'RUBIX ONLINE STORE',shot:'img/shop.webp',line:'Blank shirts, printing and merch, delivered across Ghana.',on:{android:{file:'files/RUBIX-ONLINE-STORE.apk',open:SITE+'RUBIX-ONLINE-STORE-SAMPLE/',small:'80 KB. Android 7 or newer.',steps:PHONE,web:true},iphone:{open:SITE+'RUBIX-ONLINE-STORE-SAMPLE/',web:true},windows:{file:'files/RUBIX-ONLINE-STORE-Setup.exe',open:SITE+'RUBIX-ONLINE-STORE-SAMPLE/',small:'310 KB. Windows 10 or 11. Needs internet.',steps:LAPTOP,web:true}}},
{id:'church',group:'Create, shop and worship',name:'RUBIX CHURCH APP',shot:'img/church.webp',line:'Bible verses and songs for the projector, and a notebook for your phone.',locked:true,uses:['Finds scriptures as the pastor speaks','Sends verses and songs to the projector','A notebook and prayers on your phone']},
{id:'files',group:'Create, shop and worship',name:'RUBIX FILE EXTRACTOR',shot:'img/sift.webp',line:'Find duplicate files, compare them and pack them into a ZIP.',locked:true,uses:['Find duplicate files','Compare two files','Pack the results into a ZIP']},
{id:'mic',group:'Sound and party',name:'RUBIX MIC',shot:'img/mic.webp',line:'Turn your phone into a live microphone — out through a Bluetooth speaker, or over Wi-Fi to a laptop.',approve:true,on:{android:{open:'mic/'},iphone:{open:'mic/'},windows:{open:'mic/'}}},
{id:'vibe',group:'Sound and party',name:'RUBIX VIBE',shot:'img/vibe.webp',line:'One room, everyone in — light show, shared song queue, group games and walkie-talkie over Wi-Fi.',tag:'Preview',approve:true,on:{android:{file:'files/RUBIX-VIBE.apk',small:'0.1 MB. Android 7 or newer.',steps:PHONE},iphone:{open:'vibe/'},windows:{file:'files/RUBIX-VIBE-Setup.exe',small:'0.3 MB. Windows 10 or 11.',steps:LAPTOP}}}
];
