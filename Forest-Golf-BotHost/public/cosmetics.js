export const skinInfo=[
 ['classic','Классика','#f9fff4','#c9dfed'],['gold','Слиток','#ffd34c','#d17a26'],
 ['melon','Арбуз','#65c853','#215a31'],['basket','Баскетбол','#f6a049','#b04223'],
 ['football','Футбол','#eef8fa','#273f53'],['eight','Шар №8','#778ca4','#1d2634'],
 ['planet','Планета','#63b7f2','#295fb0'],['lava','Лава','#ff8a36','#322a35'],
 ['ice','Лёд','#c3f6ff','#4d91c9'],['cyber','Кибер','#2ec5e5','#192c59'],
 ['donut','Пончик','#ff94bb','#b45b47'],['eye','Глаз','#79d4c7','#416987'],
 ['disco','Диско','#e9d8fa','#7668c9'],['signal','Сигнал','#ff7765','#b33248'],
 ['smile','Улыбка','#ffdc67','#f29839'],['prism','Призма','#d395f6','#56bcef'],
 ['tiger','Тигр','#f5a267','#693c3d'],['zebra','Зебра','#e4ecf8','#475379'],
 ['camo','Камуфляж','#a9bd71','#536c56'],['slime','Слайм','#d6fc72','#3db65f'],
 ['cosmos','Космос','#9a7cff','#28245b'],['marble','Мрамор','#fbf7f2','#b1a2c2'],
 ['ruby','Рубин','#ff6f94','#a31f42'],['bee','Пчёлка','#f7d747','#764b43'],
 ['ghost','Призрак','#cff6f6','#5bafcb']
].map(([id,name,color,light])=>({id,name,color,light}));
export const trailInfo=[
 ['air','Белый воздух','#e4ffff'],['flame','Пламя','#ff9c40'],['cyan','Неон','#56ecff'],
 ['rainbow','Радуга','#e57df5'],['emerald','Изумруд','#72ef97'],['gold','Пыльца','#ffe692'],
 ['frost','Иней','#a1defd'],['bolt','Молния','#a37dff'],['heart','Сердечки','#ff8dcc'],['smoke','Дым','#aab0ca']
].map(([id,name,color])=>({id,name,color}));
export const sinkInfo=[
 ['confetti','Конфетти',[0xffd54f,0xff5252,0x40c4ff,0x69f0ae,0xe040fb]],
 ['geyser','Гейзер',[0xff9a27,0xffe059,0xff5038]],['thunder','Гроза',[0xa887ff,0xf5ebff,0x6daaff]],
 ['coins','Монеты',[0xffc442,0xffe682,0xeaaa36]],['shards','Осколки',[0x6af1ff,0xa9d1ff,0xdbf8ff]],
 ['hearts','Салют',[0xff648e,0xffb5c8,0xffd0e8]],['neon','Неон',[0x84ff43,0x4fe9a0,0xe0ff90]],
 ['stars','Звёзды',[0xffeb7b,0xff9473,0x8dd7ff]],['sakura','Сакура',[0xffabd5,0xffdff0,0xff71b3]],
 ['vortex','Вихрь',[0x9e79ff,0xcdbbff,0x483a83]]
].map(([id,name,palette])=>({id,name,palette}));
export function checkedStyle(value={}){
 return {
  skin:skinInfo.some(i=>i.id===value?.skin)?value.skin:'classic',
  trail:trailInfo.some(i=>i.id===value?.trail)?value.trail:'air',
  sink:sinkInfo.some(i=>i.id===value?.sink)?value.sink:'confetti'
 };
}
