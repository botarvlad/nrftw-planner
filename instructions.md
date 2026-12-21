In the folder Traits you have a folder for each class in the NRFTW. You will extract the text in the 

All the images have the same pattern. The pattern is:
- on the right hand side is the description of the trait. The description has the title and the description under. And a description may have keywords which are explained under the description. 
- on the left hand side are all the traits names for that class, places on 4 rows, each for a tier. Tier 1, 2, 3, 4. Each class has 16 traits, each having it's name, it's type and it's cost of buying, one below the other.

A character may equip any trait from any class at any time. The rules is that it can only have 2 offensive traits, 2 defensive traits, an utillity and an ascension at a time. 

You will extract the relevant text from each image in the Traits folder and make a database with those traits. The database will have the class name, the trait name, the trait cost, the trait type, the trait description, the trait keywords.
The keywords are the most important to be well indexed because the enduser will search for the traits by their keywords, or by their types. The enduser will want to be able to assign those traits to it's character sheet following the rules described above.

The result of this will be a webapp which will present the user the traits in a dashboard manner, showing the classes, clicking the classes will show their traits. You can click a trait to see it's details and an option to assign it to you character trait slots. Follow the trait slots rule above. The character sheet with the traits will be visible at all times, so the user can always see their assigned traits. The user can always search for keywords a trait has, or for it's type from a dropdown with the types. The user will then be presented with the traits which match the search. So the search will act as a filter for those all traits. So the whole search functionality will work on free text (input 1) which will search and match any matching text from the traits description, input 2 will be a dropdown having all the existing keywords from the database, input 3 will be a dropown with the existing types of the traits. 

The app will be only local, only frontend logic and the app will be served on localhost. 