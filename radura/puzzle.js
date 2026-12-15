'use strict';
const Radura=(()=>{
  const levels=[{"title":"La radura","start":25,"exit":11,"initial":[0,0,2,0,5,0,1,0,0,5,0,0,4,2,0,3,5,1,0,0,0,1,0,2,5,0,0,2,0,0,0,0,4,3,0,0],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[0,1],[1,1]]],"solution":[[0,14]]},{"title":"Tra le felci","start":30,"exit":35,"initial":[1,2,3,0,5,1,0,0,5,1,2,3,0,1,0,3,0,5,2,3,4,5,0,2,0,5,1,0,3,4,0,0,0,4,5,0],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[0,1]]],"solution":[[1,16]],"friend":"mochi","friendCell":3},{"title":"Il ruscello","start":12,"exit":29,"initial":[1,0,0,0,0,1,3,4,5,1,0,0,0,0,2,3,0,5,0,3,0,5,0,0,4,0,1,0,3,0,1,0,0,0,0,1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[2,0]]],"solution":[[0,11],[1,4]]},{"title":"Sotto la quercia","start":18,"exit":29,"initial":[1,0,3,4,0,1,0,4,0,1,0,3,5,0,0,3,4,0,0,0,4,0,0,0,4,5,0,0,3,0,0,0,0,4,0,0],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[0,1],[1,1]]],"solution":[[2,21]],"friend":"luma","friendCell":4},{"title":"La soglia","start":24,"exit":5,"initial":[1,2,0,4,5,0,3,4,5,1,2,0,0,0,2,3,0,0,2,3,4,0,0,2,0,5,1,2,3,4,0,2,0,4,5,0],"shapes":[[[0,0]],[[0,0],[1,0],[0,1]],[[0,0],[1,0],[2,0]]],"solution":[[0,21],[1,21]]},{"title":"Prima neve","start":6,"exit":29,"initial":[0,0,3,4,5,0,0,4,5,1,0,3,5,0,2,3,0,5,2,3,4,5,1,0,4,0,0,2,3,0,0,0,0,0,0,1],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[0,1],[1,1]]],"solution":[[0,13],[1,32],[2,9]]},{"title":"La tana di Nives","start":24,"exit":5,"initial":[1,0,3,4,5,0,3,0,0,1,2,3,5,1,0,0,4,5,0,3,4,0,0,2,0,0,1,2,3,4,0,2,0,4,5,0],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[0,1]]],"solution":[[0,7],[1,8],[2,9]],"friend":"neve","friendCell":1},{"title":"Lago di vetro","start":30,"exit":29,"initial":[1,0,0,4,5,1,3,4,0,0,2,3,0,1,2,0,4,5,0,3,0,5,0,2,4,5,0,2,0,0,0,2,0,4,5,0],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[0,1]]],"solution":[[0,15],[1,1],[2,3]]},{"title":"La cresta","start":12,"exit":11,"initial":[1,0,3,0,5,0,0,4,5,0,2,0,0,0,0,0,0,5,0,3,4,5,1,0,4,0,0,2,0,4,0,0,3,4,5,1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[0,1]]],"solution":[[0,1],[1,3],[2,25],[0,5]]},{"title":"Il valico","start":12,"exit":35,"initial":[1,0,3,4,0,1,0,4,0,0,0,3,0,1,2,0,4,0,2,3,0,0,0,2,0,5,1,2,3,4,1,2,3,0,5,0],"shapes":[[[0,0]],[[0,0],[1,0],[0,1]],[[0,0],[1,0],[0,1],[1,1]]],"solution":[[0,24],[1,9],[2,20],[0,22]]},{"title":"La cometa","start":1,"exit":34,"initial":[0,0,3,6,5,0,0,4,0,1,0,0,5,1,2,3,0,0,2,3,4,5,1,0,4,0,0,2,3,0,0,2,3,0,0,1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[0,1],[1,1]]],"solution":[[0,8],[1,17],[2,19]]},{"title":"Luna viola","start":4,"exit":30,"initial":[6,2,3,0,0,0,0,0,5,1,0,3,5,0,0,3,4,0,2,3,0,0,1,2,4,5,1,0,3,4,0,2,3,4,5,0],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[0,1]]],"solution":[[0,7],[1,13],[2,19]]},{"title":"Il rifugio di Brugo","start":2,"exit":31,"initial":[1,0,0,0,6,0,0,4,0,1,0,0,5,1,0,3,0,5,0,0,0,5,1,2,4,5,0,2,0,4,0,0,3,0,5,1],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0]]],"solution":[[0,6],[1,18],[2,10],[0,30]],"friend":"bruma","friendCell":14},{"title":"La costellazione","start":4,"exit":30,"initial":[6,0,3,4,0,1,0,4,0,1,0,0,5,1,2,0,0,0,2,0,4,5,1,2,4,0,1,2,0,4,0,2,3,0,5,1],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[0,1],[0,2]]],"solution":[[0,19],[1,18],[2,16],[0,25]]},{"title":"Il ritorno","start":2,"exit":35,"initial":[6,0,0,4,0,1,0,4,5,1,2,3,5,0,2,0,4,5,2,0,0,0,1,0,0,0,1,0,3,4,1,2,0,4,5,0],"shapes":[[[0,0]],[[0,0],[1,0],[0,1]],[[0,0],[1,0],[0,1],[1,1]]],"solution":[[0,4],[1,19],[2,15],[0,27]]}];
  // Generated excursions are fixed, solvable boards shared by every installation.
  const excursions=[
    {"title":"Lucciole","start":24,"exit":2,"initial":[-1,3,0,1,3,-1,3,0,0,9,1,0,0,1,-1,0,2,0,3,2,0,0,0,3,0,3,9,3,2,0,-1,0,0,1,5,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[0,1],[1,1]]],"biome":0,"solution":[[1,15],[2,20],[0,22]]},
    {"title":"Ponticello","start":15,"exit":24,"initial":[-1,9,4,0,0,-1,0,3,1,5,4,3,0,4,-1,0,0,0,1,0,0,9,0,0,0,2,1,4,0,0,-1,0,3,0,0,-1],"shapes":[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[1,0],[0,1],[1,1]]],"biome":0,"solution":[[0,20],[2,22],[1,19]]},
    {"title":"Lanterna smarrita","start":25,"exit":10,"initial":[-1,-1,5,0,-1,-1,0,4,0,1,0,4,0,4,9,1,0,5,4,0,9,0,4,0,1,0,0,0,0,0,-1,-1,0,0,-1,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[0,1]]],"biome":0,"solution":[[1,21],[0,3]]},
    {"title":"Nido nel salice","start":11,"exit":24,"initial":[-1,0,0,0,5,-1,0,0,0,0,0,0,-1,0,0,0,5,9,-1,0,5,0,0,9,0,4,2,2,2,-1,0,0,0,0,5,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[0,1]]],"biome":0,"solution":[[0,22],[2,9]]},
    {"title":"Tana delle lucciole","start":29,"exit":18,"initial":[-1,5,5,0,0,-1,2,1,2,0,0,9,5,0,-1,0,0,1,0,0,0,0,0,3,1,5,0,0,4,0,-1,9,0,0,5,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[0,1],[1,1]]],"biome":0,"friend":"lumi","friendCell":21,"solution":[[2,3],[0,4],[1,4],[1,16]]},
    {"title":"Sentiero di muschio","start":34,"exit":1,"initial":[-1,0,2,0,0,-1,2,0,9,2,4,0,0,1,4,0,0,4,0,0,0,0,9,0,0,6,0,0,9,4,-1,2,0,1,0,-1],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[1,1]]],"biome":0,"solution":[[1,3],[2,20],[0,15]]},
    {"title":"Casa tra i rami","start":8,"exit":33,"initial":[-1,-1,-1,0,0,5,-1,0,0,5,0,0,-1,5,9,9,3,0,9,4,0,0,0,0,0,6,0,4,0,5,0,2,4,0,4,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[1,1]]],"biome":0,"solution":[[1,22],[2,3],[0,7]]},
    {"title":"Trifoglio","start":23,"exit":18,"initial":[-1,-1,0,0,0,9,-1,0,1,5,9,0,0,4,5,5,0,0,0,9,0,0,6,0,0,0,0,1,0,-1,1,0,4,0,-1,-1],"shapes":[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[1,0],[0,1],[1,1]]],"biome":0,"solution":[[1,2],[2,10],[0,12]]},
    {"title":"Felci di rame","start":33,"exit":12,"initial":[-1,-1,0,9,-1,-1,0,1,0,2,0,0,0,6,0,0,0,4,0,9,0,2,1,9,0,0,0,1,4,0,-1,-1,4,0,-1,-1],"shapes":[[[0,0]],[[0,0],[1,0]],[[1,0],[0,1],[1,1]]],"biome":0,"solution":[[1,25],[0,29],[2,18]]},
    {"title":"Bosco sospeso","start":29,"exit":31,"initial":[-1,-1,1,4,0,-1,-1,0,0,5,0,-1,0,3,0,0,9,0,0,4,0,0,1,9,-1,9,0,0,0,0,-1,0,6,0,4,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[2,0],[1,1]]],"biome":0,"solution":[[0,8],[2,26],[1,14],[1,4]]},
    {"title":"Fontana di miele","start":11,"exit":27,"initial":[-1,-1,4,0,5,-1,-1,0,0,0,4,0,0,0,1,1,9,0,9,9,4,0,0,6,1,0,5,0,0,9,-1,0,5,0,-1,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[1,1],[2,1]]],"biome":0,"solution":[[1,9],[0,22]]},
    {"title":"Vecchio cipresso","start":33,"exit":3,"initial":[-1,-1,0,0,0,4,-1,0,0,0,0,1,6,2,0,9,1,0,0,5,2,9,9,0,9,3,0,3,0,-1,0,0,0,0,-1,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[0,1]]],"biome":0,"solution":[[0,17],[1,2],[2,22],[0,26]]},
    {"title":"Radici cave","start":34,"exit":2,"initial":[-1,-1,0,0,4,-1,-1,0,3,1,0,-1,0,0,0,5,0,0,9,0,9,9,6,0,-1,0,9,0,1,0,-1,0,0,2,0,-1],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[2,0],[1,1]]],"biome":0,"solution":[[2,12],[1,16],[0,3],[0,27]]},
    {"title":"Riva dei salici","start":6,"exit":29,"initial":[-1,5,4,5,0,-1,0,1,0,6,0,3,3,9,-1,2,0,0,9,9,0,0,1,5,9,0,0,0,5,0,-1,0,3,3,1,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[1,1]]],"biome":0,"solution":[[2,20],[1,25],[0,24],[1,13]]},
    {"title":"Guado della lontra","start":32,"exit":6,"initial":[-1,-1,0,6,-1,-1,0,9,0,0,3,1,0,0,4,0,0,0,5,5,0,9,1,5,9,2,5,0,0,9,-1,-1,0,2,-1,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[0,0],[0,1],[1,1]]],"biome":0,"solution":[[0,20],[2,2],[1,15]]},
    {"title":"Rosa canina","start":11,"exit":32,"initial":[-1,-1,0,3,-1,-1,3,0,0,0,9,0,6,9,3,3,0,9,0,0,0,0,0,0,0,2,9,0,3,3,-1,-1,0,9,-1,-1],"shapes":[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[1,0],[1,1],[2,1]]],"biome":0,"solution":[[0,16],[1,8],[2,15],[2,20]]},
    {"title":"Fungo dorato","start":1,"exit":27,"initial":[-1,0,4,4,9,-1,-1,1,0,0,1,-1,9,9,0,1,0,2,0,0,9,6,0,0,-1,0,0,0,0,-1,-1,2,0,0,9,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[0,1],[1,1]]],"biome":0,"solution":[[0,14],[1,16],[2,8],[0,10]]},
    {"title":"Filo di rugiada","start":12,"exit":32,"initial":[-1,0,1,0,6,-1,-1,3,5,3,0,-1,0,9,3,0,0,0,9,0,9,0,0,9,0,0,4,0,0,9,-1,1,0,2,0,-1],"shapes":[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[1,0],[0,1]]],"biome":0,"solution":[[1,15],[2,21],[0,3],[2,9]]},
    {"title":"Radici intrecciate","start":2,"exit":31,"initial":[-1,-1,0,0,6,1,-1,9,0,5,9,0,4,4,9,0,3,9,3,0,0,0,2,0,0,1,3,0,0,-1,9,0,1,0,-1,-1],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[2,0],[1,1]]],"biome":0,"solution":[[1,27],[2,21],[0,24],[2,18]]},
    {"title":"Porta della collina","start":7,"exit":32,"initial":[-1,-1,0,0,9,0,-1,0,9,9,1,3,0,4,0,6,0,0,3,2,5,0,5,9,0,2,4,9,1,-1,0,1,0,0,-1,-1],"shapes":[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[1,0],[1,1]]],"biome":0,"friend":"talpa","friendCell":17,"solution":[[0,16],[1,21]]},
    {"title":"Sentiero di fuliggine","start":3,"exit":29,"initial":[-1,-1,-1,0,0,0,-1,3,0,7,0,4,-1,0,0,0,0,0,0,2,0,7,0,3,0,0,0,1,4,0,0,0,0,0,0,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[0,1],[1,1]]],"biome":1,"solution":[[1,20],[0,22],[2,18]]},
    {"title":"La prima crepa","start":1,"exit":21,"initial":[-1,0,0,3,1,-1,2,0,7,3,4,0,7,0,3,0,0,0,0,1,0,0,0,0,5,0,0,0,2,0,-1,1,0,0,2,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[1,0],[0,1],[1,1]]],"biome":1,"solution":[[1,7],[2,10],[0,15]]},
    {"title":"Salice bruciato","start":24,"exit":2,"initial":[-1,0,0,0,0,-1,0,0,3,0,0,2,0,2,1,1,0,4,5,0,5,7,0,1,0,0,0,3,3,0,-1,5,7,4,0,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[1,0],[0,1],[1,1]]],"biome":1,"solution":[[1,10],[0,19]]},
    {"title":"Eco nel camino","start":4,"exit":12,"initial":[-1,-1,0,4,0,-1,-1,0,0,0,3,0,0,0,0,0,0,0,0,5,0,0,2,0,0,0,0,7,7,0,-1,0,1,0,-1,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[0,1]]],"biome":1,"solution":[[0,33],[1,9]]},
    {"title":"Il forno spento","start":3,"exit":34,"initial":[-1,0,0,0,4,-1,4,0,0,2,1,3,-1,0,5,3,4,0,-1,0,1,3,7,0,5,0,4,4,0,-1,0,3,0,7,0,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[0,1],[1,1]]],"biome":1,"solution":[[0,23],[1,19],[2,1],[0,28]]},
    {"title":"Brace sotto la cenere","start":31,"exit":8,"initial":[-1,4,4,0,4,-1,-1,4,0,2,3,-1,2,2,0,3,7,0,0,0,6,0,5,2,4,1,7,0,0,3,-1,0,3,7,0,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[2,0],[1,1]]],"biome":1,"solution":[[0,17],[2,27],[1,17],[0,14]]},
    {"title":"Pozzo di carbone","start":2,"exit":33,"initial":[-1,0,0,7,0,-1,4,4,0,0,0,0,-1,0,7,6,2,0,-1,0,1,0,0,0,0,4,5,7,0,-1,0,0,4,0,2,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[0,0],[0,1],[1,1]]],"biome":1,"solution":[[0,13],[1,11],[2,4],[1,16]]},
    {"title":"Il ramo rosso","start":33,"exit":17,"initial":[-1,-1,0,0,-1,-1,0,2,0,2,7,5,6,0,7,0,0,0,0,3,2,0,0,4,2,0,0,4,0,0,-1,-1,7,0,-1,-1],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[1,1]]],"biome":1,"solution":[[0,28],[2,15],[1,25],[1,28]]},
    {"title":"Dune di cenere","start":33,"exit":8,"initial":[-1,-1,0,0,7,0,-1,0,0,1,5,0,0,5,4,7,0,5,0,0,0,0,0,0,1,6,0,1,0,-1,0,0,7,0,-1,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[2,0],[1,1]]],"biome":1,"solution":[[1,12],[0,16],[2,21],[0,26]]},
    {"title":"La fucina","start":5,"exit":30,"initial":[-1,-1,-1,7,0,0,-1,0,0,0,0,5,-1,0,0,1,3,7,0,0,3,0,6,4,2,0,2,0,7,0,0,4,5,1,0,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[0,1]]],"biome":1,"solution":[[2,13],[1,7],[0,25]]},
    {"title":"La torre fumante","start":7,"exit":27,"initial":[-1,-1,2,0,0,0,-1,0,2,5,6,3,0,4,7,0,7,7,7,2,0,1,5,2,4,0,0,0,1,-1,3,5,0,0,-1,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[1,0],[0,1],[1,1]]],"biome":1,"solution":[[1,20],[2,14],[0,12]]},
    {"title":"Faville gemelle","start":24,"exit":34,"initial":[-1,0,0,3,0,-1,0,0,7,5,0,0,-1,0,0,2,7,7,-1,4,0,5,0,7,0,3,6,0,3,-1,0,0,4,1,0,-1],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[0,1],[1,1]]],"biome":1,"solution":[[0,27],[2,14],[1,1]]},
    {"title":"Guado di basalto","start":3,"exit":29,"initial":[-1,-1,-1,0,0,1,-1,2,5,3,0,1,-1,7,4,0,0,7,0,0,0,0,0,3,7,0,7,0,6,0,2,1,0,5,0,-1],"shapes":[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[1,0],[2,0],[1,1]]],"biome":1,"solution":[[0,32],[2,20],[1,18]]},
    {"title":"Il solco nero","start":2,"exit":24,"initial":[-1,0,0,7,3,-1,0,0,2,0,0,0,0,6,1,7,0,0,3,0,0,0,0,7,0,4,0,3,1,0,-1,0,0,7,2,-1],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[1,1],[2,1]]],"biome":1,"solution":[[0,9],[1,21],[2,19],[0,21]]},
    {"title":"Rifugio del fabbro","start":11,"exit":24,"initial":[-1,0,4,3,0,-1,5,2,2,7,6,0,-1,5,7,4,0,5,-1,0,0,0,4,7,0,7,4,0,4,-1,1,0,1,1,4,-1],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[0,1],[1,1]]],"biome":1,"friend":"riccio","friendCell":19,"solution":[[0,20],[1,31],[2,27],[0,16]]},
    {"title":"Lo specchio scuro","start":34,"exit":12,"initial":[-1,0,0,7,7,-1,-1,3,0,5,6,-1,0,1,0,5,0,0,2,5,0,5,0,7,-1,7,1,0,7,-1,-1,0,0,5,0,-1],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[0,1]]],"biome":1,"solution":[[2,16],[1,31],[0,27],[0,1]]},
    {"title":"Soffio caldo","start":24,"exit":10,"initial":[-1,-1,1,7,0,-1,0,0,5,7,0,4,0,0,0,5,7,0,0,0,4,-1,0,6,0,0,7,0,7,0,-1,3,4,0,0,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[1,1],[2,1]]],"biome":1,"solution":[[2,6],[1,27],[0,15],[1,27]]},
    {"title":"I tre camini","start":29,"exit":31,"initial":[-1,7,0,6,7,-1,-1,0,0,0,0,-1,0,0,0,0,7,0,3,0,0,0,0,0,7,7,5,0,0,0,-1,0,0,2,0,-1],"shapes":[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[1,0],[2,0],[1,1]]],"biome":1,"solution":[[1,8],[2,20],[0,15]]},
    {"title":"Alba sulla selva","start":2,"exit":24,"initial":[-1,-1,0,0,0,-1,0,0,5,0,0,1,2,7,7,0,7,0,5,2,6,-1,7,0,0,0,0,4,2,2,-1,0,5,7,4,-1],"shapes":[[[0,0]],[[0,0],[1,0]],[[1,0],[0,1],[1,1]]],"biome":1,"solution":[[0,3],[1,6],[2,3],[0,23]]},
    {"title":"Arco di ossidiana","start":15,"exit":31,"initial":[-1,5,0,0,2,-1,1,0,6,0,7,0,3,7,-1,0,0,2,0,2,7,0,0,5,0,0,4,5,0,0,-1,0,0,7,7,-1],"shapes":[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[1,1]]],"biome":1,"solution":[[0,25],[2,22],[1,1],[0,24]]},
    {"title":"Acqua di giada","start":29,"exit":19,"initial":[-1,0,5,4,0,-1,10,1,0,0,0,1,4,0,2,0,0,3,0,0,5,2,0,0,2,0,1,0,3,0,-1,2,0,0,10,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[1,0],[0,1],[1,1]]],"biome":2,"solution":[[2,3],[0,8]]},
    {"title":"Polline sul lago","start":1,"exit":33,"initial":[-1,0,0,0,0,-1,-1,0,0,3,0,-1,1,10,3,0,3,0,0,0,5,2,5,0,-1,0,10,0,0,-1,-1,4,0,0,2,-1],"shapes":[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[1,0],[1,1]]],"biome":2,"solution":[[2,3],[0,28],[1,15]]},
    {"title":"Il faro dei loti","start":7,"exit":23,"initial":[-1,-1,-1,5,0,3,-1,0,1,1,0,0,-1,0,2,0,3,0,0,0,1,5,0,0,0,10,0,10,0,0,1,0,0,0,3,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[0,1],[1,1]]],"biome":2,"solution":[[2,26],[0,15]]},
    {"title":"Coda di libellula","start":31,"exit":10,"initial":[-1,-1,0,0,4,-1,-1,0,0,0,0,-1,0,3,3,5,0,5,0,0,2,0,10,4,-1,4,0,0,5,0,-1,0,10,4,0,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[1,1]]],"biome":2,"solution":[[1,2],[0,26]]},
    {"title":"Ponte dei salici","start":17,"exit":1,"initial":[-1,0,5,0,0,-1,-1,10,10,3,0,-1,0,0,5,0,2,0,0,4,0,5,1,5,-1,1,5,3,0,-1,-1,0,5,2,1,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[1,0],[0,1],[1,1]]],"biome":2,"solution":[[0,20],[2,25],[1,8],[0,18]]},
    {"title":"Il nastro del fiume","start":24,"exit":10,"initial":[-1,2,4,5,0,-1,-1,0,5,10,0,-1,0,0,0,1,5,0,2,10,2,0,2,0,0,5,1,6,5,0,-1,0,5,10,5,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[1,1]]],"biome":2,"solution":[[0,21],[2,14],[1,7],[0,31]]},
    {"title":"Giardino sommerso","start":29,"exit":4,"initial":[-1,0,5,2,0,-1,0,0,0,10,5,10,0,0,-1,0,0,1,0,6,10,2,2,0,4,0,1,0,5,0,-1,0,0,3,0,-1],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[0,1],[1,1]]],"biome":2,"solution":[[2,6],[0,8],[1,15]]},
    {"title":"Riva dei petali","start":1,"exit":24,"initial":[-1,0,4,1,3,-1,3,10,10,5,0,0,4,4,-1,0,0,6,0,0,5,0,3,10,0,0,0,0,0,0,-1,0,5,0,0,-1],"shapes":[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[1,0],[1,1]]],"biome":2,"solution":[[0,21],[2,18],[1,26],[2,15]]},
    {"title":"Anelli sul lago","start":23,"exit":32,"initial":[-1,-1,0,2,0,5,-1,0,5,0,0,5,0,0,10,6,0,0,10,1,0,0,1,0,0,0,0,0,10,-1,0,0,0,3,-1,-1],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[0,1],[1,1]]],"biome":2,"solution":[[2,24],[1,26],[0,7],[1,9]]},
    {"title":"La lanterna galleggiante","start":29,"exit":3,"initial":[-1,-1,6,0,0,-1,5,0,4,3,0,0,2,0,3,10,0,0,0,5,2,-1,2,4,0,10,10,2,0,0,-1,0,0,0,4,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[0,0],[0,1],[1,1]]],"biome":2,"friend":"lontra","friendCell":13,"solution":[[0,32],[1,20],[2,18]]},
    {"title":"Vento di mare","start":3,"exit":19,"initial":[-1,-1,10,0,0,-1,4,5,0,3,10,0,0,2,3,5,0,0,5,0,4,-1,0,10,4,4,6,0,0,0,-1,10,0,2,3,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[0,1]]],"biome":2,"solution":[[0,32]]},
    {"title":"Riflessi lontani","start":24,"exit":11,"initial":[-1,-1,2,0,-1,-1,0,1,0,0,4,0,10,3,0,10,3,6,0,0,5,10,0,2,0,0,10,1,0,0,-1,-1,0,0,-1,-1],"shapes":[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[1,1]]],"biome":2,"solution":[[0,14],[2,22],[1,12],[2,9]]},
    {"title":"La rotta segreta","start":18,"exit":34,"initial":[-1,0,10,0,0,-1,-1,1,4,3,0,-1,5,0,10,10,5,5,0,3,6,0,4,0,-1,0,3,3,0,-1,-1,0,0,10,0,-1],"shapes":[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[1,0],[0,1]]],"biome":2,"solution":[[0,13],[2,15],[1,31],[0,3]]},
    {"title":"Arpa di canne","start":17,"exit":24,"initial":[-1,0,0,1,0,-1,-1,0,6,3,10,-1,1,0,0,0,3,0,3,3,0,0,2,0,0,5,10,0,0,2,-1,0,10,1,10,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[2,0],[1,1]]],"biome":2,"solution":[[0,23],[2,13],[1,21]]},
    {"title":"Scia di perle","start":33,"exit":17,"initial":[-1,-1,6,0,10,10,-1,0,0,2,3,2,4,1,3,3,0,0,0,0,0,0,1,0,0,10,5,2,1,-1,0,10,1,0,-1,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[0,1]]],"biome":2,"solution":[[0,7],[2,18],[1,20],[2,7]]},
    {"title":"Le sette ninfee","start":7,"exit":33,"initial":[-1,-1,0,0,0,5,-1,0,0,10,10,10,0,10,3,10,0,0,5,3,0,5,2,0,2,4,0,4,0,-1,5,0,6,0,-1,-1],"shapes":[[[0,0]],[[0,0],[0,1]],[[0,0],[1,0],[0,1],[1,1]]],"biome":2,"solution":[[1,20],[0,23],[2,16],[0,28]]},
    {"title":"Isola delle maree","start":29,"exit":9,"initial":[-1,0,0,0,0,-1,-1,5,5,0,10,-1,5,5,0,4,6,0,10,0,0,3,4,10,0,0,0,5,0,0,-1,10,10,0,3,-1],"shapes":[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[1,0],[1,1]]],"biome":2,"solution":[[0,14],[1,2],[2,19]]},
    {"title":"Baia viola","start":32,"exit":23,"initial":[-1,-1,4,0,-1,-1,0,6,5,0,10,0,0,4,0,10,0,0,10,0,10,5,5,0,0,1,5,3,0,10,-1,-1,0,0,-1,-1],"shapes":[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[1,1]]],"biome":2,"solution":[[1,16],[0,33],[2,2]]},
    {"title":"Soglia dellâ€™alba","start":24,"exit":2,"initial":[-1,4,0,5,0,-1,0,10,6,0,1,2,4,0,0,3,10,0,10,5,3,0,0,5,0,0,1,0,3,10,-1,10,1,2,0,-1],"shapes":[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[1,1]]],"biome":2,"solution":[[0,34],[1,31],[2,7],[0,25]]},
    {"title":"Tutti a casa","start":29,"exit":24,"initial":[-1,1,0,5,5,-1,0,0,10,4,5,5,10,0,-1,0,4,1,10,2,1,6,0,0,0,0,2,10,3,0,-1,2,0,0,10,-1],"shapes":[[[0,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[0,1]]],"biome":2,"solution":[[0,22],[1,6],[2,7],[0,25]]}
  ];
  const regions=['Valle degli Aceri','Selva delle Braci','Laguna dei Loti'];
  const originalRegions=['Bosco dei Mochi','Vette innevate','Cielo stellato'];
  for(const [index,item] of levels.entries()){
    item.biome=Math.floor(index/5);
    item.region=originalRegions[item.biome];
  }
  for(const item of excursions){
    item.region=regions[item.biome];
    levels.push(item);
  }
  // Move whole rescue puzzles together with their tested solutions and guest cells.
  levels.forEach((room,i)=>room.originalIndex=i);
  // These are the stable room numbers from the original journey.
  const routes=[
    [1,3,2,16,17,18,19,21,22,23,24,5],
    [4,6,8,9,36,37,38,39,40,41,7,42,10],
    [11,12,14,56,57,58,59,13,60,61,62,15],
    [25,26,27,28,29,20,30,31,32,33,34,43,44],
    [45,46,35,47,48,49,51,52,53,54,55,63],
    [50,64,66,67,68,69,70,71,72,73,65,74,75]
  ];
  const chapters=[...originalRegions,...regions],rooms=levels.slice();
  const names=[
    'La radura|Tra le felci|La tana di Timo|Passi nel muschio|Il nocciolo|Tre ghiande|La sorgente|La quercia|Il sentiero|Il primo gelo|Brina sul ramo|La soglia del gelo',
    'Oria fra i larici|Prima neve|Il lago di vetro|La cresta|La morena|Il rifugio|La grotta azzurra|Il ghiacciaio|Vento del nord|Fiocchi leggeri|Il riparo di Nives|Polvere di stelle|La soglia celeste',
    'La cometa|Luna viola|La costellazione|Il sestante|La Via Lattea|Stelle gemelle|Il telescopio|Il rifugio di Brugo|Luce lontana|Polvere di luna|La stella ambrata|La soglia degli aceri',
    'Foglie di rame|Ponticello|Ghiande|Il faggio|La castagna|Il rifugio di Lumi|Foglie al vento|Il riccio dorato|Corteccia|Il tramonto|La scintilla|Il ramo annerito|La soglia delle braci',
    'Il tizzone|Roccia calda|La galleria di Dodo|La fucina|Radici di cenere|Il carbone|Un filo di fumo|Luce nella cenere|La sorgente tiepida|Il canneto|Riflessi verdi|La soglia dei loti',
    'Il riparo di Ago|Lo stagno|Il guado|Fiori di loto|La cascata|Il salice|Le sette ninfee|Il loto bianco|Acqua chiara|Riflessi di perla|La tana di Riva|Le ultime maree|Il portale di casa'
  ];
  levels.length=0;
  routes.forEach((route,chapter)=>{const titles=names[chapter].split('|');route.forEach((id,n)=>{
    levels.push(Object.assign(rooms[id-1],{region:chapters[chapter],biome:chapter%3,title:titles[n]}));
  })});
  const mastery=[[1,4],[2,4],[1,2],[3,4],[3,4],[2,3],[2,5],[3,4],[3,4],[3,4],[3,4],[2,3],[1,2,28],[3,4],[3,4],[4,5],[3,5],[3,5],[2,5],[2,4],[4,5],[4,5],[3,4],[4,5],[4,5],[3,4],[3,5],[4,5],[2,3],[3,4],[2,5],[2,4],[4,5],[4,5],[4,5],[3,4],[4,5],[4,5],[2,4,15],[4,5,11],[4,5],[4,5],[4,5],[3,4],[4,5],[4,5],[4,5],[4,5],[4,5],[4,5],[3,4],[3,4],[2,3,13],[3,4],[3,4],[4,5],[4,5],[4,5,11],[3,4],[4,5,12],[4,5,1],[4,5],[4,5],[4,5],[1,4,7,20,25],[4,5],[4,5],[3,4],[4,5],[4,5],[3,4],[3,4,2,13],[3,5],[4,5,28],[4,5]];
  levels.forEach((room,i)=>{const [gold,silver,...openCells]=mastery[i];room.starLimits=[gold,silver];for(const cell of openCells)room.initial[cell]=0});
  const lines=[];
  for(let n=0;n<6;n++){
    lines.push(Array.from({length:6},(_,i)=>6*n+i),Array.from({length:6},(_,i)=>6*i+n));
  }
  const touching=Array.from({length:36},(_,k)=>[k%6>0?k-1:-1,k%6<5?k+1:-1,k-6,k+6].filter(n=>n>=0&&n<36));
  let level=levels[0];
  function fit(board,slot,anchor){
    if(!Number.isInteger(anchor)||anchor<0||anchor>=36)return null;
    const cells=[];
    for(const [dx,dy] of level.shapes[slot]){
      const x=anchor%6+dx,y=Math.floor(anchor/6)+dy,k=y*6+x;
      if(x>=6||y>=6||board[k]||k===level.start||k===level.exit||k===level.friendCell)return null;
      cells.push(k);
    }
    return cells;
  }
  function move(board,slot,anchor){
    const cells=fit(board,slot,anchor);
    if(!cells)return null;
    const next=board.slice(),clear=new Set();
    cells.forEach(i=>next[i]=[1,2,4][slot]);
    const hits=new Set();
    for(const line of lines){
      const active=line.filter(i=>next[i]!==-1);
      if(active.length>=2&&active.every(i=>next[i]>0))for(const i of active)hits.add(i);
    }
    const releaseStars=[...hits].some(i=>next[i]===10);
    // Read all effects from the same board so intersections break only one ice layer.
    for(const i of hits){
      if(next[i]===6)continue;
      if(next[i]===7){next[i]=8;continue}
      clear.add(i);
    }
    const clearedLineCells=[...clear];
    for(const i of clearedLineCells)for(const n of touching[i])if(next[n]===9)clear.add(n);
    if(releaseStars)for(let i=0;i<36;i++)if(next[i]===10)clear.add(i);
    for(const i of clear)next[i]=0;
    return {next,clear};
  }
  function segment(board,start,exit,forbidden){
    const queue=[start],parent=new Map([[start,-1]]);
    for(let j=0;j<queue.length;j++){
      const k=queue[j];if(k===exit){const result=[];for(let p=k;p!==-1;p=parent.get(p))result.unshift(p);return result}
      for(const [dx,dy] of [[1,0],[0,-1],[-1,0],[0,1]]){
        const x=k%6+dx,y=Math.floor(k/6)+dy,n=6*y+x;
        if(x<0||x>5||y<0||y>5||board[n]||n===forbidden||parent.has(n))continue;
        parent.set(n,k);queue.push(n);
      }
    }
    return [];
  }

  function path(board){
    if(level.friendCell==null)return segment(board,level.start,level.exit);
    const meeting=segment(board,level.start,level.friendCell,level.exit);
    const escape=segment(board,level.friendCell,level.exit);
    return meeting.length&&escape.length?meeting.concat(escape.slice(1)):[];
  }
  function authoredHint(board,spent,remaining=Infinity){
    let checkpoint=level.initial;
    const used=new Set();
    for(const [step,choice] of level.solution.entries()){
      if(level.solution.length-step<=remaining&&used.size===spent.size&&[...used].every(slot=>spent.has(slot))&&checkpoint.every((v,i)=>board[i]===v))return choice;
      checkpoint=move(checkpoint,choice[0],choice[1]).next;
      used.add(choice[0]);if(used.size===3)used.clear();
    }
    return null;
  }
  function starsForMoves(moves){
    const [gold,silver]=level.starLimits;
    return moves<=gold?3:moves<=silver?2:1;
  }
  return {starsForMoves,get level(){return level},select(i){level=levels[i]},levels,move,path,fit,authoredHint};
})();
if(typeof module!=='undefined')module.exports=Radura;
