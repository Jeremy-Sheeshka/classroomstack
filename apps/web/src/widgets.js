import { defineAsyncComponent } from 'vue';
import MissingWidget from './components/widgets/MissingWidget.vue';
import WidgetLoading from './components/widgets/WidgetLoading.vue';

import { TOOLS, CLASSROOM_TOOLS } from '@classroomstack/catalog';
import { loadWidgetText } from './kit/i18n.js';

// Each widget's code loads the first time it's used (the offline copy keeps them all ready), with the
// widgets' own text (it isn't part of the first screen; see loadWidgetText in kit/i18n.js).
function lazy(loader) {
  return defineAsyncComponent({ loader: () => Promise.all([loader(), loadWidgetText()]).then(([m]) => m), delay: 120, timeout: 20000, loadingComponent: WidgetLoading, errorComponent: MissingWidget });
}

const ClockWidget = lazy(() => import('./components/widgets/ClockWidget.vue'));
const TimerWidget = lazy(() => import('./components/widgets/TimerWidget.vue'));
const DiceWidget = lazy(() => import('./components/widgets/DiceWidget.vue'));
const PollWidget = lazy(() => import('./components/widgets/PollWidget.vue'));
const ExitTicketWidget = lazy(() => import('./components/widgets/ExitTicketWidget.vue'));
const TextWidget = lazy(() => import('./components/widgets/TextWidget.vue'));
const TrafficLightWidget = lazy(() => import('./components/widgets/TrafficLightWidget.vue'));
const StickerWidget = lazy(() => import('./components/widgets/StickerWidget.vue'));
const DrawWidget = lazy(() => import('./components/widgets/DrawWidget.vue'));
const ImageWidget = lazy(() => import('./components/widgets/ImageWidget.vue'));
const TimetableWidget = lazy(() => import('./components/widgets/TimetableWidget.vue'));
const RandomNameWidget = lazy(() => import('./components/widgets/RandomNameWidget.vue'));
const SoundLevelWidget = lazy(() => import('./components/widgets/SoundLevelWidget.vue'));
const GroupMakerWidget = lazy(() => import('./components/widgets/GroupMakerWidget.vue'));
const ScoreboardWidget = lazy(() => import('./components/widgets/ScoreboardWidget.vue'));
const VideoWidget = lazy(() => import('./components/widgets/VideoWidget.vue'));
const VisualTimerWidget = lazy(() => import('./components/widgets/VisualTimerWidget.vue'));
const CalendarWidget = lazy(() => import('./components/widgets/CalendarWidget.vue'));
const EventCountdownWidget = lazy(() => import('./components/widgets/EventCountdownWidget.vue'));
const StopwatchWidget = lazy(() => import('./components/widgets/StopwatchWidget.vue'));
const HyperlinkWidget = lazy(() => import('./components/widgets/HyperlinkWidget.vue'));
const WorkSymbolsWidget = lazy(() => import('./components/widgets/WorkSymbolsWidget.vue'));
const EmbedWidget = lazy(() => import('./components/widgets/EmbedWidget.vue'));
const QrWidget = lazy(() => import('./components/widgets/QrWidget.vue'));
const DocumentWidget = lazy(() => import('./components/widgets/DocumentWidget.vue'));
const PdfWidget = lazy(() => import('./components/widgets/PdfWidget.vue'));
const MusicWidget = lazy(() => import('./components/widgets/MusicWidget.vue'));
const DoNowWidget = lazy(() => import('./components/widgets/DoNowWidget.vue'));
const AgendaWidget = lazy(() => import('./components/widgets/AgendaWidget.vue'));
const ParticipationWidget = lazy(() => import('./components/widgets/parts/ParticipationSurface.vue'));
const GrowTreeWidget = lazy(() => import('./components/widgets/GrowTreeWidget.vue'));
const SoundboardWidget = lazy(() => import('./components/widgets/SoundboardWidget.vue'));
const RhythmBuilderWidget = lazy(() => import('./components/widgets/RhythmBuilderWidget.vue'));
const CanadaMapWidget = lazy(() => import('./components/widgets/CanadaMapWidget.vue'));
const WorldMapWidget = lazy(() => import('./components/widgets/WorldMapWidget.vue'));
const EuropeMapWidget = lazy(() => import('./components/widgets/EuropeMapWidget.vue'));
const LinkingCubesWidget = lazy(() => import('./components/widgets/LinkingCubesWidget.vue'));
const LabelPictureWidget = lazy(() => import('./components/widgets/LabelPictureWidget.vue'));
const BuzzersWidget = lazy(() => import('./components/widgets/BuzzersWidget.vue'));
const ActivityClockWidget = lazy(() => import('./components/widgets/ActivityClockWidget.vue'));
const PosterWidget = lazy(() => import('./components/widgets/PosterWidget.vue'));
const BubbleLettersWidget = lazy(() => import('./components/widgets/BubbleLettersWidget.vue'));
const CertificatesWidget = lazy(() => import('./components/widgets/CertificatesWidget.vue'));
const StepByStepWidget = lazy(() => import('./components/widgets/StepByStepWidget.vue'));
const CompassWidget = lazy(() => import('./components/widgets/CompassWidget.vue'));
const QuizGameWidget = lazy(() => import('./components/widgets/QuizGameWidget.vue'));
const LockWidget = lazy(() => import('./components/widgets/LockWidget.vue'));
const BackgroundWidget = lazy(() => import('./components/widgets/BackgroundWidget.vue'));
const ThemeWidget = lazy(() => import('./components/widgets/ThemeWidget.vue'));
const RosterWidget = lazy(() => import('./components/widgets/RosterWidget.vue'));
const ClassroomJobsWidget = lazy(() => import('./components/widgets/ClassroomJobsWidget.vue'));
const JournalWidget = lazy(() => import('./components/widgets/JournalWidget.vue'));
const KiddleWidget = lazy(() => import('./components/widgets/KiddleWidget.vue'));
const PianoWidget = lazy(() => import('./components/widgets/PianoWidget.vue'));
const ChromaticTunerWidget = lazy(() => import('./components/widgets/ChromaticTunerWidget.vue'));
const PixelArtWidget = lazy(() => import('./components/widgets/PixelArtWidget.vue'));
const MetronomeWidget = lazy(() => import('./components/widgets/MetronomeWidget.vue'));
const ProblemWidget = lazy(() => import('./components/widgets/ProblemWidget.vue'));
const SlideshowWidget = lazy(() => import('./components/widgets/SlideshowWidget.vue'));
const ChecklistWidget = lazy(() => import('./components/widgets/ChecklistWidget.vue'));
const CheckInWidget = lazy(() => import('./components/widgets/CheckInWidget.vue'));
const ClassPointsWidget = lazy(() => import('./components/widgets/ClassPointsWidget.vue'));
const HundredsChartWidget = lazy(() => import('./components/widgets/HundredsChartWidget.vue'));
const CrosswordWidget = lazy(() => import('./components/widgets/CrosswordWidget.vue'));
const CodeLockWidget = lazy(() => import('./components/widgets/CodeLockWidget.vue'));
const HotPotatoWidget = lazy(() => import('./components/widgets/HotPotatoWidget.vue'));
const ReactionTimerWidget = lazy(() => import('./components/widgets/ReactionTimerWidget.vue'));
const BirthdayCakeWidget = lazy(() => import('./components/widgets/BirthdayCakeWidget.vue'));
const GetToKnowWidget = lazy(() => import('./components/widgets/GetToKnowWidget.vue'));
const WeatherWidget = lazy(() => import('./components/widgets/WeatherWidget.vue'));
const HallPassWidget = lazy(() => import('./components/widgets/HallPassWidget.vue'));
const DismissalWidget = lazy(() => import('./components/widgets/DismissalWidget.vue'));
const LearningGoalsWidget = lazy(() => import('./components/widgets/LearningGoalsWidget.vue'));
const RubricWidget = lazy(() => import('./components/widgets/RubricWidget.vue'));
const FourCornersWidget = lazy(() => import('./components/widgets/FourCornersWidget.vue'));
const StickyNotesWidget = lazy(() => import('./components/widgets/StickyNotesWidget.vue'));
const VennWidget = lazy(() => import('./components/widgets/VennWidget.vue'));
const WordCloudWidget = lazy(() => import('./components/widgets/WordCloudWidget.vue'));
const CoverWidget = lazy(() => import('./components/widgets/CoverWidget.vue'));
const FlipTilesWidget = lazy(() => import('./components/widgets/FlipTilesWidget.vue'));
const ReadAloudWidget = lazy(() => import('./components/widgets/ReadAloudWidget.vue'));
const CalculatorWidget = lazy(() => import('./components/widgets/CalculatorWidget.vue'));
const ThermometerWidget = lazy(() => import('./components/widgets/ThermometerWidget.vue'));
const MeasuringCupWidget = lazy(() => import('./components/widgets/MeasuringCupWidget.vue'));
const MetricWidget = lazy(() => import('./components/widgets/MetricWidget.vue'));
const NumberBondsWidget = lazy(() => import('./components/widgets/NumberBondsWidget.vue'));
const RandomNumberWidget = lazy(() => import('./components/widgets/RandomNumberWidget.vue'));
const LetterGridWidget = lazy(() => import('./components/widgets/LetterGridWidget.vue'));
const NumberGridWidget = lazy(() => import('./components/widgets/NumberGridWidget.vue'));
const MathChampionWidget = lazy(() => import('./components/widgets/MathChampionWidget.vue'));
const TicTacToeWidget = lazy(() => import('./components/widgets/TicTacToeWidget.vue'));
const DrumPadWidget = lazy(() => import('./components/widgets/DrumPadWidget.vue'));
const WebcamWidget = lazy(() => import('./components/widgets/WebcamWidget.vue'));
const FlashcardsWidget = lazy(() => import('./components/widgets/FlashcardsWidget.vue'));
const BaseTenWidget = lazy(() => import('./components/widgets/BaseTenWidget.vue'));
const MoneyWidget = lazy(() => import('./components/widgets/MoneyWidget.vue'));
const WordBuilderWidget = lazy(() => import('./components/widgets/WordBuilderWidget.vue'));
const FractionStripsWidget = lazy(() => import('./components/widgets/FractionStripsWidget.vue'));
const NumberLineWidget = lazy(() => import('./components/widgets/NumberLineWidget.vue'));
const TeachingClockWidget = lazy(() => import('./components/widgets/TeachingClockWidget.vue'));
const RollCallWidget = lazy(() => import('./components/widgets/RollCallWidget.vue'));
const SeatingWidget = lazy(() => import('./components/widgets/SeatingWidget.vue'));
const StationsWidget = lazy(() => import('./components/widgets/StationsWidget.vue'));
const LunchWidget = lazy(() => import('./components/widgets/LunchWidget.vue'));
const TodosWidget = lazy(() => import('./components/widgets/TodosWidget.vue'));
const TenFrameWidget = lazy(() => import('./components/widgets/TenFrameWidget.vue'));
const RekenrekWidget = lazy(() => import('./components/widgets/RekenrekWidget.vue'));
const ArraysWidget = lazy(() => import('./components/widgets/ArraysWidget.vue'));
const GeoboardWidget = lazy(() => import('./components/widgets/GeoboardWidget.vue'));
const PatternBlocksWidget = lazy(() => import('./components/widgets/PatternBlocksWidget.vue'));
const SentenceBuilderWidget = lazy(() => import('./components/widgets/SentenceBuilderWidget.vue'));
const WordSearchWidget = lazy(() => import('./components/widgets/WordSearchWidget.vue'));
const WordGuessWidget = lazy(() => import('./components/widgets/WordGuessWidget.vue'));
const StoryDiceWidget = lazy(() => import('./components/widgets/StoryDiceWidget.vue'));
const AlphabetCardsWidget = lazy(() => import('./components/widgets/AlphabetCardsWidget.vue'));
const MemoryWidget = lazy(() => import('./components/widgets/MemoryWidget.vue'));
const QuizBoardWidget = lazy(() => import('./components/widgets/QuizBoardWidget.vue'));
const ConnectFourWidget = lazy(() => import('./components/widgets/ConnectFourWidget.vue'));
const BingoWidget = lazy(() => import('./components/widgets/BingoWidget.vue'));
const MergeGameWidget = lazy(() => import('./components/widgets/MergeGameWidget.vue'));
const WouldYouRatherWidget = lazy(() => import('./components/widgets/WouldYouRatherWidget.vue'));
const XylophoneWidget = lazy(() => import('./components/widgets/XylophoneWidget.vue'));
const RhythmWidget = lazy(() => import('./components/widgets/RhythmWidget.vue'));
const CoordinateGridWidget = lazy(() => import('./components/widgets/CoordinateGridWidget.vue'));
const GraphMakerWidget = lazy(() => import('./components/widgets/GraphMakerWidget.vue'));
const SpellingScrambleWidget = lazy(() => import('./components/widgets/SpellingScrambleWidget.vue'));
const WordOfTheDayWidget = lazy(() => import('./components/widgets/WordOfTheDayWidget.vue'));
const CheckersWidget = lazy(() => import('./components/widgets/CheckersWidget.vue'));
const SudokuWidget = lazy(() => import('./components/widgets/SudokuWidget.vue'));
const DotsBoxesWidget = lazy(() => import('./components/widgets/DotsBoxesWidget.vue'));
const FractionCirclesWidget = lazy(() => import('./components/widgets/FractionCirclesWidget.vue'));
const PlayingCardsWidget = lazy(() => import('./components/widgets/PlayingCardsWidget.vue'));
const NoteReadingWidget = lazy(() => import('./components/widgets/NoteReadingWidget.vue'));
const TangramWidget = lazy(() => import('./components/widgets/TangramWidget.vue'));
const ProtractorWidget = lazy(() => import('./components/widgets/ProtractorWidget.vue'));
const RulerWidget = lazy(() => import('./components/widgets/RulerWidget.vue'));
const FrenchWordsWidget = lazy(() => import('./components/widgets/FrenchWordsWidget.vue'));
const AlgebraTilesWidget = lazy(() => import('./components/widgets/AlgebraTilesWidget.vue'));
const SpectrogramWidget = lazy(() => import('./components/widgets/SpectrogramWidget.vue'));
const MelodyMakerWidget = lazy(() => import('./components/widgets/MelodyMakerWidget.vue'));
const ChordsWidget = lazy(() => import('./components/widgets/ChordsWidget.vue'));
const SoundWavesWidget = lazy(() => import('./components/widgets/SoundWavesWidget.vue'));
const ActivityWidget = lazy(() => import('./components/widgets/ActivityWidget.vue'));

// Which component renders each widget type. Metadata (names, sizes, icons, descriptions) lives in
// packages/catalog so the app, the marketing site and the parity check all agree.
const COMPONENTS = {
  'letter-grid': LetterGridWidget,
  'number-grid': NumberGridWidget,
  clock: ClockWidget,
  timer: TimerWidget,
  dice: DiceWidget,
  poll: PollWidget,
  'exit-ticket': ExitTicketWidget,
  text: TextWidget,
  'traffic-light': TrafficLightWidget,
  sticker: StickerWidget,
  image: ImageWidget,
  timetable: TimetableWidget,
  'name-picker': RandomNameWidget,
  'noise-meter': SoundLevelWidget,
  'group-maker': GroupMakerWidget,
  scoreboard: ScoreboardWidget,
  video: VideoWidget,
  'visual-timer': VisualTimerWidget,
  draw: DrawWidget,
  calendar: CalendarWidget,
  countdown: EventCountdownWidget,
  stopwatch: StopwatchWidget,
  link: HyperlinkWidget,
  'work-symbols': WorkSymbolsWidget,
  embed: EmbedWidget,
  'qr-code': QrWidget,
  document: DocumentWidget,
  pdf: PdfWidget,
  music: MusicWidget,
  'do-now': DoNowWidget,
  agenda: AgendaWidget,
  participation: ParticipationWidget,
  'grow-tree': GrowTreeWidget,
  soundboard: SoundboardWidget,
  'rhythm-builder': RhythmBuilderWidget,
  'canada-map': CanadaMapWidget,
  'world-map': WorldMapWidget,
  'europe-map': EuropeMapWidget,
  'linking-cubes': LinkingCubesWidget,
  'label-picture': LabelPictureWidget,
  buzzers: BuzzersWidget,
  'activity-clock': ActivityClockWidget,
  poster: PosterWidget,
  'bubble-letters': BubbleLettersWidget,
  certificates: CertificatesWidget,
  'step-by-step': StepByStepWidget,
  compass: CompassWidget,
  'quiz-game': QuizGameWidget,
  lock: LockWidget,
  background: BackgroundWidget,
  themes: ThemeWidget,
  'class-list': RosterWidget,
  'classroom-jobs': ClassroomJobsWidget,
  journal: JournalWidget,
  'kid-search': KiddleWidget,
  piano: PianoWidget,
  tuner: ChromaticTunerWidget,
  'pixel-art': PixelArtWidget,
  metronome: MetronomeWidget,
  'problem-generator': ProblemWidget,
  activity: ActivityWidget,
  gallery: SlideshowWidget,
  checklist: ChecklistWidget,
  'check-in': CheckInWidget,
  'class-points': ClassPointsWidget,
  'hundreds-chart': HundredsChartWidget,
  crossword: CrosswordWidget,
  'code-lock': CodeLockWidget,
  'hot-potato': HotPotatoWidget,
  'reaction-timer': ReactionTimerWidget,
  'birthday-cake': BirthdayCakeWidget,
  'get-to-know': GetToKnowWidget,
  weather: WeatherWidget,
  'hall-pass': HallPassWidget,
  dismissal: DismissalWidget,
  'learning-goals': LearningGoalsWidget,
  rubric: RubricWidget,
  'four-corners': FourCornersWidget,
  'sticky-notes': StickyNotesWidget,
  venn: VennWidget,
  'word-cloud': WordCloudWidget,
  cover: CoverWidget,
  'flip-tiles': FlipTilesWidget,
  'read-aloud': ReadAloudWidget,
  calculator: CalculatorWidget,
  thermometer: ThermometerWidget,
  'measuring-cup': MeasuringCupWidget,
  metric: MetricWidget,
  'number-bonds': NumberBondsWidget,
  'random-number': RandomNumberWidget,
  'tic-tac-toe': TicTacToeWidget,
  'math-champion': MathChampionWidget,
  'drum-pad': DrumPadWidget,
  webcam: WebcamWidget,
  flashcards: FlashcardsWidget,
  'base-ten': BaseTenWidget,
  money: MoneyWidget,
  'word-builder': WordBuilderWidget,
  'fraction-strips': FractionStripsWidget,
  'number-line': NumberLineWidget,
  'teaching-clock': TeachingClockWidget,
  'roll-call': RollCallWidget,
  seating: SeatingWidget,
  stations: StationsWidget,
  lunch: LunchWidget,
  todos: TodosWidget,
  'ten-frame': TenFrameWidget,
  rekenrek: RekenrekWidget,
  arrays: ArraysWidget,
  geoboard: GeoboardWidget,
  'pattern-blocks': PatternBlocksWidget,
  'sentence-builder': SentenceBuilderWidget,
  'word-search': WordSearchWidget,
  'word-guess': WordGuessWidget,
  'story-dice': StoryDiceWidget,
  alphabet: AlphabetCardsWidget,
  memory: MemoryWidget,
  'quiz-board': QuizBoardWidget,
  'connect-four': ConnectFourWidget,
  bingo: BingoWidget,
  'merge-game': MergeGameWidget,
  'would-you-rather': WouldYouRatherWidget,
  xylophone: XylophoneWidget,
  rhythm: RhythmWidget,
  'coordinate-grid': CoordinateGridWidget,
  'graph-maker': GraphMakerWidget,
  'spelling-scramble': SpellingScrambleWidget,
  'word-of-the-day': WordOfTheDayWidget,
  checkers: CheckersWidget,
  sudoku: SudokuWidget,
  'dots-boxes': DotsBoxesWidget,
  'fraction-circles': FractionCirclesWidget,
  'playing-cards': PlayingCardsWidget,
  'note-reading': NoteReadingWidget,
  tangram: TangramWidget,
  protractor: ProtractorWidget,
  ruler: RulerWidget,
  'french-words': FrenchWordsWidget,
  'algebra-tiles': AlgebraTilesWidget,
  spectrogram: SpectrogramWidget,
  'melody-maker': MelodyMakerWidget,
  chords: ChordsWidget,
  'sound-waves': SoundWavesWidget,
};

/** Older saved widgets still need their names, sizes and renderers. */
export const WIDGET_BY_TYPE = Object.fromEntries(TOOLS.filter(t => COMPONENTS[t.type]).map(t => [t.type, { ...t, comp: COMPONENTS[t.type] }]));
export const WIDGETS = CLASSROOM_TOOLS.map(t => WIDGET_BY_TYPE[t.type]);

/** The component for a stored widget; unknown types get a clear "missing" card instead of a blank box. */
export function componentFor(type) {
  return COMPONENTS[type] || MissingWidget;
}

export const COMPONENT_TYPES = Object.keys(COMPONENTS);
