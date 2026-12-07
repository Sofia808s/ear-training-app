// «Різдвяна мандрівка» — scenario for a Christmas festival rooted in Ukrainian tradition.
// Status: draft for the author's approval (scenario, repertoire, art). Dates are NOT approved.
// Repertoire is limited to verified data that already exists in the app plus pieces marked
// for verification; nothing is presented as verified notation before it is checked.

export const christmas = Object.freeze({
  id: 'christmas',
  title: 'Різдвяна мандрівка',
  subtitle: 'Від першої зірки до щедрого вечора',
  announceDays: 7,
  countdownDays: 3,
  teaser: 'Скоро в застосунку засвітиться перша зірка. Зимова мандрівка українськими колядками й щедрівками — сім вечорів музики.',
  intro: {
    scene: 'Зимове вікно: свічка на підвіконні, за склом — сніг і перша зірка. На столі — розгорнутий зошит із нотами колядки.',
    text: 'У Святвечір чекають першої зірки. Потім колядники несуть пісні від хати до хати. Пройдімо цей шлях і послухаймо, як зроблена ця музика.'
  },
  chapters: Object.freeze([
    {id: 'star', title: 'Перша зірка', culture: 'Святвечір починається, коли на небі з\'являється перша зірка.',
      skill: 'pitch', mission: 'Звуковий маршрут різдвяного мотиву: познач, куди рухається кожен звук.', mechanic: 'game:trail',
      piece: null},
    {id: 'koliadka', title: 'Нова радість стала', culture: 'Колядки співають на Різдво, ходячи від хати до хати.',
      skill: 'memory', mission: 'Віднови початок колядки в нотному зошиті (перший звук заданий).', mechanic: 'dictation',
      piece: 'nova-radist', needs: 'Звірений нотний запис колядки (перша фраза).'},
    {id: 'vertep', title: 'Вертеп', culture: 'Вертеп — пересувний ляльковий театр-скринька з різдвяною виставою.',
      skill: 'rhythm', mission: 'Не загуби пульс: тримай рівний крок вертепної ходи без метронома.', mechanic: 'game:pulse',
      piece: null},
    {id: 'bells', title: 'Дзвони над селом', culture: 'Святкові дзвони кличуть на службу; їхні удари накладаються, як голоси.',
      skill: 'intervals', mission: 'Порівняй два дзвони: який інтервал між ними — терція чи квінта?', mechanic: 'intervals',
      piece: null},
    {id: 'shchedryk', title: 'Щедрий вечір', culture: 'Щедрівки співають на Щедрий вечір — в останній вечір старого року, з побажаннями щедрості й добра.',
      skill: 'rhythm', mission: 'Відчуй пульс «Щедрика» й упізнай його чотиризвучний мотив серед схожих.', mechanic: 'game:memory',
      piece: 'shchedryk'},
    {id: 'carol-of-bells', title: 'Як «Щедрик» облетів світ', culture: 'У 1922 році Український хор Олександра Кошиця заспівав «Щедрик» у Карнегі-холі; згодом мелодія стала відомою як Carol of the Bells.',
      skill: 'memory', mission: 'Музичний детектив: знайди змінений звук у мотиві «Щедрика».', mechanic: 'game:detective',
      piece: 'shchedryk', needs: 'Дату й місце концерту звірити за джерелом перед публікацією.'},
    {id: 'gift', title: 'Музичний подарунок', culture: 'Колядники отримують гостинці, а господарі — побажання добра.',
      skill: 'creative', mission: 'Склади власний короткий мотив-побажання й збережи його.', mechanic: 'experiments',
      piece: null}
  ]),
  reward: {id: 'christmas-star', title: 'Різдвяна зірка', text: 'Пройдено всі сім вечорів «Різдвяної мандрівки».'},
  afterwards: 'Після свята твори мандрівки лишаються в «Відкритті → Музика», а зірка — у профілі.'
});
