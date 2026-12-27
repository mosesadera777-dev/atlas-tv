/**
 * Old films at the Internet Archive, chosen by hand. Rules for this list:
 * - Shown to the public before 1931, so free of copyright in the United States (95 years).
 * - Made in the United States, or by people who died more than 70 years ago, which is what most other countries ask.
 * - An upload that shows the film alone, and no copy of a new disc.
 * A film with a year after 1930 waits until 95 years are full: films of 1931 may come on 1 January 2027.
 */
export interface Classic {
  /** Identifier at archive.org */
  id: string;
  title: string;
  year: number;
  /** Director or star, for the search. */
  who: string;
}
const c = (id: string, title: string, year: number, who: string): Classic => ({ id, title, year, who });

export const CLASSICS: Classic[] = [
  c("The_General_Buster_Keaton", "The General", 1926, "Buster Keaton"),
  c("Nosferatu_most_complete_version_93_mins.", "Nosferatu", 1922, "F. W. Murnau"),
  c("CC_1917_06_17_TheImmigrant", "The Immigrant", 1917, "Charlie Chaplin"),
  c("ThePhantomoftheOpera", "The Phantom of the Opera", 1925, "Lon Chaney"),
  c("OneWeek", "One Week", 1920, "Buster Keaton"),
  c("markofzorro-1920", "The Mark of Zorro", 1920, "Douglas Fairbanks"),
  c("ATripToTheMoonGeorgeMelies", "A Trip to the Moon", 1902, "Georges Méliès"),
  c("lost_world", "The Lost World", 1925, "Wallace Beery"),
  c("CC_1916_12_04_TheRink", "The Rink", 1916, "Charlie Chaplin"),
  c("abraham_lincoln", "Abraham Lincoln", 1930, "D. W. Griffith, Walter Huston"),
  c("MyMovie_20190318", "Sherlock Jr.", 1924, "Buster Keaton"),
  c("DasKabinettdesDoktorCaligariTheCabinetofDrCaligari", "The Cabinet of Dr. Caligari", 1920, "Robert Wiene"),
  c("TheGreatTrainRobbery_555", "The Great Train Robbery", 1903, "Edwin S. Porter"),
  c("20000LeaguesUndertheSea", "20,000 Leagues Under the Sea", 1916, "Stuart Paton"),
  c("SteamboatBillJr", "Steamboat Bill, Jr.", 1928, "Buster Keaton"),
  c("EasyStreet1917", "Easy Street", 1917, "Charlie Chaplin"),
  c("The_Hunchback_of_Notre_Dame", "The Hunchback of Notre Dame", 1923, "Lon Chaney"),
  c("TheBlackPirate1926DouglasFairbanksSRAndy", "The Black Pirate", 1926, "Douglas Fairbanks"),
  c("Cops1922", "Cops", 1922, "Buster Keaton"),
  c("DrJekyllandMrHyde", "Dr. Jekyll and Mr. Hyde", 1920, "John Barrymore"),
  c("ThiefOfBagdad1924", "The Thief of Bagdad", 1924, "Douglas Fairbanks"),
  c("CC_1916_10_02_ThePawnshop", "The Pawnshop", 1916, "Charlie Chaplin"),
  c("The_Cat_and_the_Canary", "The Cat and the Canary", 1927, "Laura La Plante"),
  c("mymovie_202004", "The Navigator", 1924, "Buster Keaton"),
  c("AliceInWonderland1915_503", "Alice in Wonderland", 1915, "Viola Savoy"),
  c("TheGolem_893", "The Golem", 1920, "Paul Wegener"),
  c("CC_1917_10_22_TheAdventurer", "The Adventurer", 1917, "Charlie Chaplin"),
  c("FairbanksRobinHood1922", "Robin Hood", 1922, "Douglas Fairbanks"),
  c("college", "College", 1927, "Buster Keaton"),
  c("ChelovekskinoapparatomManWithAMovieCamera", "Man with a Movie Camera", 1929, "Dziga Vertov"),
  c("ThePlayhouse", "The Playhouse", 1921, "Buster Keaton"),
  c("The_Three_Musketeers", "The Three Musketeers", 1921, "Douglas Fairbanks"),
  c("The_Impossible_Voyage", "The Impossible Voyage", 1904, "Georges Méliès"),
  c("TheBat1926WithSoundtrack", "The Bat", 1926, "Roland West"),
  c("MyMovie_201801", "Our Hospitality", 1923, "Buster Keaton"),
  c("CharlieChaplinsTheCure1917", "The Cure", 1917, "Charlie Chaplin"),
  c("WayDownEast_201312", "Way Down East", 1920, "D. W. Griffith, Lillian Gish"),
  c("iron_mask", "The Iron Mask", 1929, "Douglas Fairbanks"),
  c("TheHauntedHouse", "The Haunted House", 1921, "Buster Keaton"),
  c("ThePoorLittleRichGirl", "The Poor Little Rich Girl", 1917, "Mary Pickford"),
  c("mymovie_20190920", "He Who Gets Slapped", 1924, "Lon Chaney"),
  c("speedy_1928", "Speedy", 1928, "Harold Lloyd"),
  c("TheBoat", "The Boat", 1921, "Buster Keaton"),
  c("OrphansoftheStorm", "Orphans of the Storm", 1921, "D. W. Griffith, Lillian Gish"),
  c("SherlockHolmes1916", "Sherlock Holmes", 1916, "William Gillette"),
  c("silent-girl-shy", "Girl Shy", 1924, "Harold Lloyd"),
  c("TheMonster1925", "The Monster", 1925, "Lon Chaney"),
  c("my-movie_202208", "Seven Chances", 1925, "Buster Keaton"),
  c("Gertie", "Gertie the Dinosaur", 1914, "Winsor McCay"),
  c("LittleLordFauntleroy_201402", "Little Lord Fauntleroy", 1921, "Mary Pickford"),
  c("CollegeDays", "The Freshman", 1925, "Harold Lloyd"),
  c("Faust1926_201808", "Faust", 1926, "F. W. Murnau"),
  c("my-movie_202111", "Go West", 1925, "Buster Keaton"),
  c("silent-peter-pan", "Peter Pan", 1924, "Betty Bronson"),
  c("silent-within-our-gates", "Within Our Gates", 1920, "Oscar Micheaux"),
  c("Intolerance", "Intolerance", 1916, "D. W. Griffith, Lillian Gish"),
];
