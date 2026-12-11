[out:json][timeout:180];
area["ISO3166-1"="EG"]["admin_level"="2"]->.eg;
(
  nwr(area.eg)["tourism"~"^(attraction|museum|gallery|viewpoint|zoo|aquarium|theme_park|hotel|hostel|motel|guest_house|apartment|chalet|camp_site|resort)$"];
  nwr(area.eg)["amenity"~"^(restaurant|cafe|fast_food|food_court|ice_cream|place_of_worship|theatre|arts_centre)$"];
  nwr(area.eg)["historic"~"^(archaeological_site|castle|fort|monument|memorial|ruins|tomb|palace|monastery)$"];
  nwr(area.eg)["leisure"~"^(park|garden|nature_reserve|water_park)$"];
  nwr(area.eg)["natural"~"^(beach|cave_entrance|hot_spring)$"];
);
out center tags;