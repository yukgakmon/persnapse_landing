(() => {
  const scene = document.querySelector(".context-scene");
  if (!scene || !("ResizeObserver" in window) || !("IntersectionObserver" in window)) return;

  const showcase = scene.closest(".hero-showcase");
  const sky = showcase.querySelector(".context-constellation");
  const skyContext = sky.getContext("2d");
  const canvas = scene.querySelector(".context-network");
  const context = canvas.getContext("2d");
  if (!context || !skyContext) return;

  const card = scene.querySelector(".context-card");
  const nodes = Array.from(scene.querySelectorAll(".context-node"));
  const mapLayer = scene.querySelector(".context-map-layer");
  const mapBack = scene.querySelector(".context-map-back");
  const hint = scene.parentElement.querySelector(".context-hint");
  const people = [];
  const customerIndices = new Map();
  const personByIndex = new Map();
  const customers = {
    park: { name:"박 고객님", phone:"1234", job:"자영업", relation:"김 고객님 소개", consult:"보험 서류 확인", life:"카페 오픈", contract:"자동차보험", countdown:"D-30", month:"12월", date:"1", day:"화요일", promise:"다시 연락", x:.48, y:.43 },
    kim: { name:"김 고객님", phone:"5678", job:"회사원", relation:"박 고객님을 소개", consult:"자녀 보장 상담", life:"둘째 출산", contract:"건강보험", countdown:"D-14", month:"12월", date:"3", day:"목요일", promise:"자료 전달", x:.22, y:.24 },
    lee: { name:"이 고객님", phone:"9012", job:"프리랜서", relation:"최 고객님 가족", consult:"보험료 점검", life:"이사 준비", contract:"운전자보험", countdown:"D-21", month:"12월", date:"5", day:"토요일", promise:"방문 상담", x:.77, y:.27 },
    choi: { name:"최 고객님", phone:"3456", job:"회사원", relation:"이 고객님 가족", consult:"실손 보장 문의", life:"최근 이직", contract:"실손보험", countdown:"D-7", month:"12월", date:"8", day:"화요일", promise:"안부 연락", x:.70, y:.73 }
  };
  let mode = "map";
  let selected = null;
  let mapStartedAt = null;
  let autoPreview = false;
  let selectedIndex = 0;
  let mapAvatarOffset = 12;
  let returnStartedAt = null;

  // Seven hubs form a constellation with a gently rounded upper crown.
  // Original stars remain in place; the crown extends the authored image plane.
  const graphPoints=[], graphEdges=[];
  let seed=312017;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const OVERVIEW_YAW=24, OVERVIEW_PITCH=-24;
  const angleY=OVERVIEW_YAW*Math.PI/180,angleX=OVERVIEW_PITCH*Math.PI/180;
  const screenX=[Math.cos(angleY),0,Math.sin(angleY)];
  const screenY=[Math.sin(angleY)*Math.sin(angleX),Math.cos(angleX),-Math.cos(angleY)*Math.sin(angleX)];
  const screenZ=[-Math.sin(angleY)*Math.cos(angleX),Math.sin(angleX),Math.cos(angleY)*Math.cos(angleX)];
  const vec=(p,q)=>[p.x-q.x,p.y-q.y,p.z-q.z];
  const plus=(a,b)=>a.map((v,i)=>v+b[i]);
  const times=(a,t)=>a.map(v=>v*t);
  function worldPoint(u,v,z,root=false,key=null){
    const k=1-.245*z;
    const w=plus(plus(times(screenX,u*k),times(screenY,v*k)),times(screenZ,z));
    return {x:w[0],y:w[1],z:w[2],u,v,viewZ:z,root,key};
  }
  // Traced from the selected concept image. The opening-view XY positions
  // and visible connections are authored by the image, not the layout algorithm.
  // Pixel-measured reference atlas: x, y, luminance, core radius, RGB, opacity.
  // Each edge stores the measured centerline width and ink, not a generated weight.
  const traceNodes=[[1072,494,254.1,10.14,253,253,255,0.994],[573,670,254.0,12.18,253,253,255,0.993],[366,431,255.0,9.1,254,254,255,0.995],[1300,212,254.0,8.61,254,254,255,0.995],[810,320,215.8,7.57,232,225,255,0.923],[475,102,245,9.2,250,241,255,0.97],[929,54,234,8.8,245,233,255,0.94],[156,450,249.6,3.95,253,253,255,0.954],[242,672,245.4,4.03,252,251,255,0.963],[1504,208,243.2,4.11,250,248,255,0.962],[201,339,245.4,4.07,254,254,255,0.935],[1173,588,254.1,4.11,252,252,255,0.949],[1584,250,250.1,4.18,255,253,255,0.939],[471,371,245.0,3.61,245,242,255,0.967],[977,714,246.9,4.22,250,249,255,0.958],[445,402,250.6,4.15,253,249,255,0.953],[349,507,245.1,3.7,246,243,255,0.962],[1108,544,249.2,4.48,255,255,254,0.97],[1359,82,248.2,4.51,254,254,255,0.953],[1441,419,249.4,3.61,242,239,255,0.981],[727,551,243.0,4.18,251,251,255,0.938],[1113,623,243.6,4.33,253,254,255,0.939],[920,536,245.6,3.95,253,251,255,0.928],[1424,177,247.1,4.41,254,254,255,0.948],[1261,146,246.3,3.87,248,246,255,0.939],[1575,336,243.0,3.83,236,230,255,0.967],[1296,541,247.4,4.55,254,254,255,0.956],[496,565,245.0,4.58,253,252,255,0.952],[718,708,250.0,4.89,254,254,255,0.966],[1318,568,234.1,3.87,243,240,255,0.947],[1383,445,233.7,4.11,238,232,255,0.967],[292,307,237.9,3.91,246,244,255,0.928],[1436,363,235.0,4.15,245,243,255,0.946],[640,560,250.0,4.89,254,255,255,0.961],[368,692,234.8,3.7,234,228,255,0.933],[1211,470,227.2,3.74,238,234,255,0.92],[1131,222,236.4,3.57,231,224,255,0.953],[1195,298,231.5,4.37,245,240,255,0.934],[518,816,249.3,5.17,253,253,255,0.977],[1111,364,247.4,5.05,255,255,254,0.959],[618,781,248.4,5.11,255,255,255,0.96],[873,216,222.4,4.11,229,222,255,0.967],[75,573,225.3,3.74,231,220,255,0.962],[408,761,252.9,5.23,255,255,255,0.983],[962,560,235.2,3.83,236,234,255,0.937],[258,771,223.2,3.66,223,219,255,0.948],[1176,136,227.3,3.91,231,220,255,0.934],[300,489,226.2,3.66,228,219,255,0.952],[235,399,254.9,4.98,254,254,255,0.984],[107,554,225.8,4.03,231,223,255,0.942],[399,299,224.6,3.74,230,220,255,0.924],[324,644,213.7,3.83,225,217,255,0.915],[1478,401,219.2,3.74,223,215,255,0.926],[851,514,215.1,3.91,222,218,255,0.921],[1071,253,227.3,3.29,233,229,255,0.91],[827,462,210.2,3.74,224,212,255,0.9],[1332,365,206.4,3.74,220,210,255,0.913],[491,849,199.3,4.11,221,209,255,0.893],[891,616,254.0,5.5,254,253,255,0.995],[429,310,215.8,3.39,220,212,255,0.885],[1291,356,206.2,3.48,226,216,255,0.852],[653,482,201.2,3.99,216,206,255,0.892],[1392,95,202.0,3.29,215,207,255,0.856],[1398,293,198.2,3.78,222,212,255,0.845],[379,596,191.8,3.91,221,211,255,0.842],[1047,659,193.7,3.74,218,210,255,0.845],[1543,345,206.2,3.29,219,210,255,0.853],[669,392,195.8,4.44,220,206,255,0.89],[1468,117,201.7,3.66,226,213,255,0.804],[545,747,202.0,3.95,214,206,255,0.885],[965,196,196.4,3.61,218,207,255,0.81],[197,432,199.0,3.09,216,211,255,0.842],[268,743,191.1,4.3,219,208,255,0.837],[324,720,189.7,3.19,218,207,255,0.808],[893,704,178.2,4.07,218,208,255,0.789],[901,417,177.9,3.39,215,203,255,0.796],[1284,397,188.2,3.24,214,207,255,0.786],[946,400,189.4,4.26,222,212,255,0.789],[1071,353,174.2,3.52,215,204,255,0.769],[721,435,173.7,3.34,214,202,255,0.742],[1229,422,171.2,3.7,210,196,255,0.768],[200,523,169.8,3.57,215,201,255,0.76],[1002,271,193.2,3.34,218,208,255,0.813],[490,284,172.0,3.48,216,204,255,0.741],[905,592,219.0,3.34,232,229,255,0.88],[504,497,182.9,2.93,224,209,255,0.764],[852,251,224.4,2.52,229,224,255,0.907],[492,455,167.6,4.07,218,205,255,0.723],[767,470,176.4,3.04,218,209,255,0.732],[1018,682,196.4,2.71,216,210,255,0.817],[722,363,173.5,3.43,206,197,255,0.772],[1368,323,185.9,2.76,220,210,255,0.789],[991,353,165.0,3.34,213,200,255,0.71],[762,676,164.7,3.34,221,205,255,0.688],[546,512,162.0,3.29,206,194,255,0.701],[694,294,159.0,3.48,216,203,255,0.689],[471,637,165.5,3.61,216,200,255,0.693],[463,423,197.8,2.65,218,213,255,0.824],[427,616,177.1,2.76,211,207,255,0.744],[827,713,152.4,3.66,214,199,255,0.676],[887,363,162.6,3.78,212,199,255,0.709],[768,262,161.8,3.29,222,205,255,0.66],[388,338,193.5,2.26,221,213,255,0.841],[740,304,166.8,2.93,214,200,255,0.737],[1115,245,168.9,3.09,210,196,255,0.742],[1265,492,157.1,3.43,215,199,255,0.663],[806,501,178.2,2.59,216,206,255,0.751],[600,498,193.9,2.19,214,214,255,0.842],[646,265,150.7,3.48,220,203,255,0.636],[556,279,151.1,3.57,218,203,255,0.635],[1515,83,144.9,3.74,220,205,255,0.618],[786,289,173.6,2.39,216,211,255,0.722],[249,544,148.3,3.19,210,199,255,0.635],[786,531,156.1,2.65,206,202,255,0.703],[685,810,149.9,4.3,213,199,255,0.617],[942,348,135.6,2.99,207,192,255,0.586],[1177,273,211.8,2.03,227,221,255,0.873],[258,358,151.7,3.04,214,199,255,0.665],[464,731,232.9,2.46,236,231,255,0.935],[532,615,242.9,2.39,242,237,255,0.956],[293,747,178.9,2.82,210,203,255,0.8],[426,554,132.5,3.24,211,195,255,0.556],[1032,287,117.7,3.09,212,195,255,0.495],[802,744,118.5,3.43,210,198,255,0.476],[1018,582,115.4,3.24,208,191,255,0.48],[793,378,117.5,2.71,208,192,255,0.507],[1004,214,109.3,3.24,206,183,255,0.463],[799,694,110.0,3.04,212,198,255,0.437],[542,249,137.8,2.11,210,199,255,0.564],[1035,622,135.5,2.26,209,203,255,0.581],[1360,598,97.3,3.52,216,193,255,0.382],[1501,328,100.4,3.24,210,185,255,0.414],[295,689,102.3,2.99,205,189,255,0.415],[1094,315,94.2,3.09,205,187,255,0.391],[1343,493,143.6,1.95,204,198,255,0.659],[246,488,94.5,3.14,206,184,255,0.379],[1012,382,131.7,1.6,209,205,255,0.535],[622,282,97.3,2.71,203,185,255,0.41],[647,514,141.2,1.78,222,216,255,0.598],[787,581,80.4,3.04,199,180,255,0.333],[1444,302,79.9,3.43,210,184,255,0.307],[586,593,85.5,2.71,205,177,255,0.349],[721,826,80.8,3.52,197,178,255,0.304],[757,386,82.1,2.65,201,184,255,0.332],[694,454,139.8,1.78,221,216,255,0.593],[762,798,75.1,3.66,209,182,255,0.288],[750,501,126.3,1.38,213,209,255,0.535],[999,171,105.9,1.95,205,200,255,0.456],[930,249,81.7,2.59,211,199,255,0.311],[1081,641,125.3,1.69,225,210,255,0.509],[1171,367,86.3,2.33,213,199,255,0.326],[827,360,141.4,1.15,223,215,255,0.567],[1048,381,106.3,1.6,210,206,255,0.405],[333,366,70.6,2.76,205,184,255,0.259],[1180,227,95.4,2.71,195,189,255,0.373],[271,519,94.1,1.49,217,207,255,0.336],[1308,468,68.6,2.46,200,187,255,0.238],[450,339,75.3,1.87,190,183,255,0.291],[656,798,125.3,1.6,231,221,255,0.473],[1480,156,65.8,2.52,198,191,255,0.234],[410,713,69.6,2.39,188,171,255,0.256],[656,299,74.5,1.95,203,197,255,0.276],[400,532,60.6,2.82,190,181,255,0.209],[1026,150,184.8,3.19,219,207,255,0.793],[177,581,177.3,3.52,213,202,255,0.752],[488,682,166.8,2.99,222,209,255,0.679],[294,567,158.1,2.99,223,208,255,0.65],[527,221,151.5,3.24,212,199,255,0.654],[1031,407,151.9,3.04,216,200,255,0.659],[596,324,153.1,3.29,220,205,255,0.629],[695,612,165.0,2.88,228,213,255,0.668],[286,531,163.7,2.71,216,198,255,0.693],[604,466,142.8,3.24,212,198,255,0.62],[1221,374,143.7,3.09,210,197,255,0.63],[877,445,152.6,2.99,216,198,255,0.659],[933,645,149.1,2.99,217,207,255,0.604],[842,390,140.4,3.09,215,202,255,0.575],[608,271,90.9,1.69,198,192,255,0.379],[714,325,60.6,2.52,194,176,255,0.208],[975,589,57.1,2.65,187,174,255,0.187],[1122,573,74.0,1.69,201,199,255,0.244],[473,333,57.1,2.46,189,166,255,0.19],[1155,177,83.3,1.6,212,208,255,0.321],[1099,238,91.0,2.03,200,193,255,0.386],[911,561,84.6,2.46,208,201,255,0.306],[474,483,49.2,2.65,189,169,255,0.14],[1182,444,84.6,2.19,217,201,255,0.308],[986,388,56.6,2.03,192,190,255,0.173],[1165,451,67.8,2.03,208,195,255,0.239],[1238,504,48.2,2.65,195,190,255,0.117],[158,257,100.4,2.85,172,173,255,0.274],[177,189,228.3,3.45,236,225,255,0.926],[236,118,220.9,3.96,252,246,255,0.893],[306,51,151.7,3.04,214,199,255,0.665],[391,3,237.9,3.91,246,244,255,0.928],[469,-22,224.6,3.74,230,220,255,0.924],[558,-51,225.8,4.26,241,225,255,0.935],[660,-40,193.8,3.22,211,211,255,0.779],[744,-98,225.8,4.24,243,237,255,0.975],[822,-64,105.6,2.22,188,146,255,0.234],[912,-105,70.9,2.13,174,175,255,0.319],[1000,-76,141.2,1.78,222,216,255,0.598],[1095,-50,243.0,4.18,251,251,255,0.938],[1174,-7,229.0,4.38,247,237,255,0.908],[1256,24,235.2,3.83,236,234,255,0.937],[1307,95,188.7,3.46,237,205,255,0.619],[213,239,197.7,2.96,215,206,255,0.688],[270,182,93.7,2.1,177,148,255,0.216],[310,139,199.0,3.09,216,211,255,0.842],[347,94,254.9,4.98,254,254,255,0.984],[416,48,70.6,2.76,205,184,255,0.259],[436,189,226.2,3.66,228,219,255,0.952],[352,227,145.9,3.59,217,192,255,0.563],[285,265,196.8,3.31,216,199,255,0.649],[417,239,163.7,2.71,216,198,255,0.693],[545,51,250.6,4.15,253,249,255,0.953],[594,118,228.8,3.93,249,230,255,0.893],[628,7,87.8,2.63,195,156,255,0.353],[698,37,183.8,2.98,214,202,255,0.581],[772,-4,238.2,3.37,245,224,255,0.959],[827,88,232.9,2.46,236,231,255,0.935],[723,145,241.5,4.16,236,235,255,0.953],[681,226,242.9,2.39,242,237,255,0.956],[579,190,178.3,3.44,230,191,255,0.685],[776,209,69.4,2.76,169,151,255,0.213],[851,160,249.3,5.17,253,253,255,0.977],[906,124,202.0,3.95,214,206,255,0.885],[1001,-9,250.0,4.89,254,255,255,0.961],[1076,82,164.7,3.34,221,205,255,0.688],[1114,25,95.2,2.44,199,175,255,0.329],[1199,75,167.2,3.17,205,185,255,0.553],[1158,185,94.5,2.15,175,148,255,0.299],[1032,103,250.0,4.89,254,254,255,0.966],[978,184,125.3,1.6,231,221,255,0.473],[1097,163,187.1,2.99,235,201,255,0.777],[1251,113,234.2,4.11,240,225,255,0.932],[263,61,245.4,4.07,254,254,255,0.935],[496,-2,193.5,2.26,221,213,255,0.841],[666,100,89.5,1.73,173,151,255,0.318],[873,-31,245.0,4.58,253,252,255,0.952],[1196,36,254.0,5.5,254,253,255,0.995],[329,188,65.8,2.41,192,171,255,0.238],[530,153,63.8,2.82,173,149,255,0.263],[831,18,165.5,3.61,216,200,255,0.693],[204,160,197.6,2.43,231,188,255,0.586],[232,197,105.7,1.44,188,156,255,0.211],[284,108,63.6,1.74,184,159,255,0.248],[310,222,169.8,3.57,215,201,255,0.76],[361,161,199.5,2.41,230,189,255,0.523],[385,119,80.7,1.59,186,152,255,0.32],[397,199,94.1,1.49,217,207,255,0.336],[433,132,72.3,2.01,208,162,255,0.26],[494,71,155.0,2.49,235,207,255,0.721],[483,175,245.1,3.7,246,243,255,0.962],[537,89,148.5,3.14,225,206,255,0.699],[568,18,245.0,3.61,245,242,255,0.967],[583,64,197.8,2.65,218,213,255,0.824],[618,154,192.3,2.27,234,198,255,0.498],[643,192,245.0,4.58,253,252,255,0.952],[648,-17,59.2,2.56,184,147,255,0.208],[704,-22,179.7,2.56,234,204,255,0.592],[739,72,60.7,1.33,218,153,255,0.179],[769,107,252.9,5.23,255,255,255,0.983],[800,117,77.8,1.58,218,149,255,0.304],[868,95,189.2,3.08,228,213,255,0.477],[884,24,242.9,2.39,242,237,255,0.956],[951,-22,169.2,3.19,225,199,255,0.683],[964,119,248.4,5.11,255,255,255,0.96],[1036,43,165.6,3.13,227,197,255,0.728],[1096,115,77.6,1.99,217,154,255,0.289],[1176,112,178.2,4.07,218,208,255,0.789],[1150,57,105.8,2.59,203,180,255,0.242],[1227,46,219.0,3.34,232,229,255,0.88],[1217,174,95.5,2.65,188,167,255,0.279]];
  const traceEdges=[[0,17,66.4,1.71,223,207,255,0.543],[0,26,108.4,1.95,231,215,255,0.747],[0,35,57.6,1.89,213,193,255,0.408],[0,39,113.7,1.78,231,222,255,0.767],[0,44,134.9,1.68,241,232,255,0.789],[0,77,65.1,1.54,219,203,255,0.485],[1,28,75.7,1.68,219,205,255,0.542],[1,33,141.2,1.7,239,232,255,0.822],[1,40,107.8,1.66,226,215,255,0.725],[1,58,114.2,1.68,225,216,255,0.768],[1,69,99.5,1.71,228,216,255,0.774],[1,118,128.7,1.56,236,226,255,0.846],[1,119,105.5,1.73,236,225,255,0.83],[2,15,80.5,1.61,221,210,255,0.631],[2,16,70.4,1.68,218,206,255,0.482],[2,27,123.6,1.55,236,225,255,0.761],[2,47,76.8,1.58,225,213,255,0.502],[2,48,102.1,1.7,229,220,255,0.692],[2,102,14.2,1.66,198,185,255,0.128],[3,18,123.0,1.72,225,217,255,0.718],[3,23,105.8,1.72,224,211,255,0.688],[3,24,62.2,1.53,223,210,255,0.458],[3,37,124.0,1.53,232,221,255,0.782],[3,46,40.2,1.63,221,202,255,0.327],[4,82,62.2,2.11,207,191,255,0.517],[4,86,74.6,1.58,219,205,255,0.49],[4,90,85.4,1.64,220,208,255,0.555],[4,100,53.8,1.41,226,210,255,0.394],[4,103,32.2,1.68,212,198,255,0.241],[7,49,31.5,1.52,208,199,255,0.205],[7,71,46.3,1.72,216,207,255,0.375],[8,51,28.3,1.4,205,195,255,0.205],[8,72,33.6,1.64,216,205,255,0.235],[9,12,41.9,1.45,221,202,255,0.287],[9,23,32.0,1.61,209,196,255,0.261],[10,31,41.1,1.55,214,204,255,0.311],[10,48,79.0,1.31,224,211,255,0.496],[11,17,75.0,1.48,222,210,255,0.52],[11,21,89.0,1.61,219,215,255,0.6],[12,25,49.5,1.69,210,204,255,0.38],[13,15,68.0,1.51,215,202,255,0.439],[13,97,14.3,2.23,196,185,255,0.122],[14,74,42.1,1.57,217,201,255,0.275],[14,89,59.1,1.49,214,203,255,0.366],[15,97,15.8,2.2,214,187,255,0.149],[16,47,48.3,1.49,223,205,255,0.343],[17,21,92.0,1.66,218,209,255,0.556],[18,62,28.6,1.71,220,205,255,0.267],[19,30,36.7,1.54,213,204,255,0.252],[19,52,34.2,1.41,219,206,255,0.267],[20,33,68.4,1.6,218,203,255,0.505],[20,55,25.0,1.45,216,201,255,0.185],[20,113,10.9,1.65,207,204,255,0.088],[22,53,63.1,1.66,221,211,255,0.387],[23,68,13.0,1.65,201,193,255,0.121],[24,46,27.1,1.53,212,198,255,0.231],[25,66,51.7,1.83,218,207,255,0.408],[26,29,40.9,1.66,230,210,255,0.398],[27,119,136.7,1.64,241,234,255,0.776],[28,93,35.3,1.61,210,202,255,0.26],[28,114,19.6,1.35,205,194,255,0.138],[29,30,52.5,1.37,209,203,255,0.366],[31,117,43.8,1.55,208,198,255,0.304],[32,52,16.5,1.46,217,194,255,0.126],[32,56,48.8,1.53,214,203,255,0.344],[32,63,33.4,1.49,213,195,255,0.272],[34,73,28.3,1.55,207,203,255,0.206],[35,80,20.1,1.83,207,195,255,0.15],[35,105,11.8,1.57,204,187,255,0.105],[36,104,15.5,1.6,206,199,255,0.111],[36,116,24.5,1.4,210,205,255,0.179],[37,39,105.6,1.54,225,215,255,0.682],[37,116,54.9,1.45,218,212,255,0.362],[38,40,112.5,1.47,224,213,255,0.701],[38,57,53.7,1.47,213,201,255,0.348],[38,69,119.6,1.8,233,227,255,0.747],[39,78,17.2,1.48,215,197,255,0.174],[41,70,38.4,1.54,212,201,255,0.272],[41,86,76.5,1.58,210,202,255,0.507],[42,49,28.1,1.53,220,200,255,0.191],[43,118,125.6,1.62,231,225,255,0.771],[43,120,32.0,1.77,212,196,255,0.218],[44,58,69.4,1.65,227,213,255,0.503],[44,84,41.8,1.28,211,192,255,0.287],[45,72,52.5,1.56,208,206,255,0.353],[45,120,26.5,2.15,198,191,255,0.201],[48,71,20.6,1.62,219,203,255,0.152],[48,117,61.3,1.77,218,206,255,0.447],[49,81,20.3,1.48,214,208,255,0.156],[50,59,32.0,1.75,223,204,255,0.238],[50,102,35.8,1.62,198,195,255,0.243],[53,55,50.4,1.52,210,198,255,0.304],[54,82,40.1,1.64,211,201,255,0.306],[54,104,39.0,1.65,203,194,255,0.296],[55,88,30.3,1.94,204,193,255,0.226],[55,106,28.9,1.63,200,190,255,0.193],[56,60,40.4,1.63,223,212,255,0.277],[56,91,12.5,1.63,210,198,255,0.079],[58,74,22.6,1.62,202,192,255,0.182],[58,84,60.2,2.45,212,203,255,0.616],[59,83,36.1,1.77,217,197,255,0.242],[60,76,12.8,1.87,200,187,255,0.123],[60,80,20.2,1.49,206,194,255,0.162],[61,67,48.2,1.5,214,205,255,0.335],[61,107,38.7,2.02,206,194,255,0.324],[63,91,46.3,1.42,219,206,255,0.31],[64,98,27.2,1.71,218,202,255,0.177],[65,89,48.8,1.43,224,212,255,0.33],[67,87,55.9,1.59,214,207,255,0.357],[67,90,69.4,1.63,221,207,255,0.46],[68,110,15.7,1.63,204,191,255,0.144],[72,120,30.5,1.49,218,197,255,0.281],[73,120,28.7,1.44,201,193,255,0.204],[74,99,42.7,1.54,212,205,255,0.273],[75,77,35.7,1.69,210,201,255,0.259],[75,100,18.6,1.69,200,186,255,0.156],[76,80,29.6,1.55,209,197,255,0.212],[77,92,9.3,1.79,191,187,255,0.089],[77,115,20.9,1.92,201,197,255,0.162],[79,88,10.2,1.63,211,198,255,0.114],[81,112,27.0,1.92,222,208,255,0.164],[83,109,27.1,1.72,202,191,255,0.2],[85,87,15.1,1.71,198,191,255,0.122],[87,97,16.1,1.81,209,196,255,0.112],[94,107,29.0,1.43,210,194,255,0.22],[95,103,34.8,1.66,220,204,255,0.251],[95,108,23.7,1.57,216,198,255,0.181],[96,98,33.8,1.56,220,206,255,0.235],[101,111,20.1,1.77,218,210,255,0.139],[106,113,10.1,1.58,186,181,255,0.088],[2,153,5.2,2.23,228,232,255,0.043],[3,154,40.9,1.68,211,201,255,0.312],[12,131,11.3,1.59,216,203,255,0.083],[26,134,4.9,1.69,198,209,255,0.035],[30,134,15.7,1.44,194,189,255,0.129],[31,153,13.8,1.43,204,197,255,0.1],[32,131,19.0,1.49,204,186,255,0.166],[33,138,7.6,1.63,183,171,255,0.073],[34,160,3.5,1.64,226,208,250,0.025],[40,158,4.8,1.95,233,226,255,0.037],[47,155,10.3,2.05,208,190,255,0.093],[51,132,5.9,1.68,198,198,255,0.048],[61,138,4.6,1.76,212,186,255,0.046],[65,129,13.9,1.59,200,194,255,0.112],[65,149,4.0,1.66,215,201,255,0.034],[66,131,5.8,2.0,230,213,255,0.046],[70,126,8.8,1.5,196,187,255,0.072],[70,147,5.6,1.71,186,171,255,0.05],[72,132,8.2,1.84,197,194,255,0.067],[79,144,6.9,1.51,213,202,255,0.043],[81,135,11.1,1.79,202,185,255,0.107],[82,122,6.6,1.36,182,200,255,0.058],[88,146,7.8,1.83,180,174,255,0.059],[93,127,4.0,1.77,218,220,255,0.035],[99,123,8.4,2.05,205,197,255,0.068],[104,154,24.0,1.67,211,194,255,0.181],[109,128,5.2,1.66,208,205,255,0.05],[112,155,8.4,1.65,225,213,255,0.071],[114,158,36.9,1.5,224,212,255,0.289],[142,145,13.7,1.93,214,205,255,0.1],[0,188,4.2,1.65,208,181,255,0.053],[20,139,2.7,1.47,150,147,183,0.025],[22,44,10.4,1.52,207,207,255,0.078],[22,184,40.8,1.73,213,202,255,0.29],[36,182,2.5,1.67,171,174,255,0.027],[36,183,5.2,1.68,187,166,255,0.054],[40,69,3.5,2.17,191,178,255,0.049],[46,182,5.7,1.81,188,181,255,0.049],[47,81,8.8,1.57,206,203,255,0.059],[47,171,5.8,2.36,182,175,255,0.056],[49,164,3.6,1.39,199,199,255,0.029],[51,64,10.2,1.78,211,197,255,0.092],[52,66,10.2,1.4,212,194,255,0.072],[52,131,2.9,1.66,190,169,255,0.049],[53,106,6.3,1.25,188,204,255,0.046],[53,113,5.7,1.35,219,195,255,0.041],[54,183,29.8,1.95,202,188,255,0.242],[55,174,5.3,2.15,185,178,255,0.053],[61,172,6.9,1.71,228,207,255,0.057],[77,100,8.2,1.5,240,230,255,0.056],[80,186,6.9,2.04,230,212,255,0.043],[81,164,6.3,1.71,195,184,255,0.055],[84,184,30.4,1.77,210,201,255,0.213],[92,136,3.6,1.94,195,179,255,0.027],[94,172,5.9,1.66,206,190,255,0.053],[96,119,2.7,1.93,224,185,245,0.025],[99,127,3.9,2.29,202,185,255,0.043],[108,177,11.5,1.95,208,188,255,0.098],[109,169,4.3,1.65,222,178,255,0.055],[109,177,4.2,1.95,178,175,255,0.034],[123,145,2.7,2.27,192,177,226,0.025],[128,167,7.7,2.39,204,182,255,0.081],[136,168,3.7,1.99,195,174,255,0.049],[147,163,4.7,1.86,193,205,255,0.038],[150,173,3.5,2.2,217,172,255,0.029],[151,176,4.4,2.05,198,173,255,0.041],[166,171,5.5,2.26,185,166,255,0.053],[5,215,80.5,1.61,221,210,255,0.631],[5,253,70.4,1.68,218,206,255,0.482],[5,258,123.6,1.55,236,225,255,0.761],[5,211,76.8,1.58,225,213,255,0.502],[5,209,102.1,1.7,229,220,255,0.692],[5,237,14.2,1.66,198,185,255,0.128],[236,194,41.1,1.55,214,204,255,0.311],[236,209,79.0,1.31,224,211,255,0.496],[255,215,68.0,1.51,215,202,255,0.439],[255,256,14.3,2.23,196,185,255,0.122],[215,256,15.8,2.2,214,187,255,0.149],[253,211,48.3,1.49,223,205,255,0.343],[258,222,136.7,1.64,241,234,255,0.776],[194,193,43.8,1.55,208,198,255,0.304],[209,208,20.6,1.62,219,203,255,0.152],[209,193,61.3,1.77,218,206,255,0.447],[195,237,35.8,1.62,198,195,255,0.243],[5,210,5.2,2.23,228,232,255,0.043],[194,210,13.8,1.43,204,197,255,0.1],[211,250,10.3,2.05,208,190,255,0.093],[211,247,8.8,1.57,206,203,255,0.059],[211,214,5.8,2.36,182,175,255,0.056],[6,232,75.7,1.68,219,205,255,0.542],[6,227,141.2,1.7,239,232,255,0.822],[6,267,107.8,1.66,226,215,255,0.725],[6,240,114.2,1.68,225,216,255,0.768],[6,226,99.5,1.71,228,216,255,0.774],[6,220,128.7,1.56,236,226,255,0.846],[6,265,105.5,1.73,236,225,255,0.83],[202,227,68.4,1.6,218,203,255,0.505],[239,265,136.7,1.64,241,234,255,0.776],[232,228,35.3,1.61,210,202,255,0.26],[225,267,112.5,1.47,224,213,255,0.701],[225,226,119.6,1.8,233,227,255,0.747],[262,220,125.6,1.62,231,225,255,0.771],[204,240,69.4,1.65,227,213,255,0.503],[204,272,41.8,1.28,211,192,255,0.287],[240,270,22.6,1.62,202,192,255,0.182],[240,272,60.2,2.45,212,203,255,0.616],[227,201,7.6,1.63,183,171,255,0.073],[267,233,4.8,1.95,233,226,255,0.037],[267,226,3.5,2.17,191,178,255,0.049],[243,265,2.7,1.93,224,185,245,0.025],[213,31,50.4,1.58,200,206,255,0.294],[213,10,31.9,1.63,212,197,255,0.332],[223,167,42.7,1.67,223,192,255,0.33],[211,83,81.0,1.54,232,213,255,0.416],[222,108,23.3,1.68,210,193,255,0.33],[222,95,61.6,1.67,237,228,255,0.418],[225,41,34.0,1.7,231,204,255,0.331],[205,18,56.9,1.69,233,220,255,0.432],[235,24,74.9,1.74,245,216,255,0.463],[233,70,62.2,1.6,234,220,255,0.539],[234,163,47.5,1.72,218,209,255,0.335],[190,10,41.7,1.71,221,210,255,0.26],[46,270,29.5,1.42,206,182,255,0.256],[262,263,10.3,2.05,208,190,255,0.093],[241,247,30.4,1.77,210,201,255,0.088],[230,272,7.6,1.63,183,171,255,0.073],[220,264,5.8,2.0,230,213,255,0.046],[257,258,4.8,1.95,233,226,255,0.037],[261,262,2.5,1.67,171,174,255,0.027],[234,269,3.5,1.64,226,208,250,0.025],[215,254,17.2,1.48,215,197,255,0.174],[191,244,7.6,1.63,183,171,255,0.073],[242,253,13.8,1.43,204,197,255,0.065],[248,250,6.9,2.04,230,212,255,0.043],[208,246,5.6,1.71,186,171,255,0.05],[212,247,8.8,1.5,196,187,255,0.072],[207,208,13.8,1.43,204,197,255,0.1],[216,257,13.9,1.59,200,194,255,0.112],[218,260,4.3,1.65,222,178,255,0.055],[270,271,11.1,1.79,202,185,255,0.07],[217,255,2.5,1.67,171,174,255,0.027],[192,246,5.7,1.81,188,181,255,0.049],[248,249,6.9,2.04,230,212,255,0.043],[231,234,8.2,1.84,197,194,255,0.067],[249,251,4.2,1.95,178,175,255,0.034],[218,261,3.5,2.2,217,172,255,0.029],[218,238,13.8,1.43,204,197,255,0.059],[221,238,5.2,2.23,228,232,255,0.043],[191,206,5.7,1.35,219,195,255,0.041],[227,268,36.1,1.77,217,197,255,0.242],[197,260,20.9,1.92,201,197,255,0.162],[206,213,9.3,1.79,191,187,255,0.089],[239,266,2.7,1.93,224,185,245,0.025],[219,243,43.8,1.55,208,198,255,0.304],[221,224,3.5,1.64,226,208,250,0.025],[199,239,5.2,2.23,228,232,255,0.043],[237,252,3.6,1.39,199,199,255,0.029],[202,229,19.0,1.49,204,186,255,0.068],[203,229,2.7,1.47,150,147,183,0.025],[196,217,13.8,1.43,204,197,255,0.075],[200,239,2.7,1.47,150,147,183,0.025],[198,260,10.2,1.4,212,194,255,0.072],[228,269,6.9,2.04,230,212,255,0.043],[241,248,6.9,2.04,230,212,255,0.043],[230,235,5.7,1.35,219,195,255,0.041],[212,214,42.7,1.54,212,205,255,0.273],[220,263,3.5,1.64,226,208,250,0.025],[254,256,27.2,1.71,218,202,255,0.177],[205,235,43.8,1.55,208,198,255,0.29]];
  const customerIds=["park","kim","lee","choi","han","nam","yu"];
  const hubCount=customerIds.length;
  const traceCenter=[830,466],traceUnit=760;
  const rootDepth=[.41,.51,.36,.34,.15,.29,.19];
  function tracePoint(item,i){
    const [px,py,light,radius,r,g,b,alpha]=item,u=(px-traceCenter[0])/traceUnit,v=(py-traceCenter[1])/traceUnit;
    const prominence=Math.max(.12,Math.min(1,(light-85)/165));
    const ax=u*Math.cos(.27)-v*Math.sin(.27),ay=u*Math.sin(.27)+v*Math.cos(.27);
    const crown=i===5||i===6||i>=190;
    const cap=crown?.46:.12+.50*Math.sqrt(Math.max(0,1-(ax/1.12)**2-(ay/.60)**2));
    const raw=crown?(alpha-.55)*.87+(random()-.5)*.09:(prominence-.52)*.86+(random()-.5)*.15-(i>=119?.13:0);
    const z=Math.min(cap,Math.max(-cap,i<hubCount?rootDepth[i]:raw));
    const p=worldPoint(u,v,z,i<hubCount,i<hubCount?customerIds[i]:null);
    p.prominence=i<hubCount?1:prominence;p.traced=true;p.viewZ=z;p.depthCap=cap;p.radius=radius;p.ink=[r,g,b,alpha];
    return p;
  }
  traceNodes.forEach((n,i)=>graphPoints.push(tracePoint(n,i)));
  // Relax only the depth coordinate of connected stars. The reference
  // image's foreground composition and the seven customer anchors stay fixed.
  // This prevents a straight image line from turning into a long spear
  // along the camera axis when the sculpture is viewed from another angle.
  const desiredDepth=graphPoints.map(p=>p.viewZ),relaxedDepth=desiredDepth.slice();
  for(let pass=0;pass<36;pass++){
    for(const [a,b] of traceEdges){
      const p=graphPoints[a],q=graphPoints[b];
      const maxGap=.075+.48*Math.hypot(p.u-q.u,p.v-q.v);
      const delta=relaxedDepth[a]-relaxedDepth[b];
      if(Math.abs(delta)<=maxGap)continue;
      const change=(delta-Math.sign(delta)*maxGap)*.52;
      if(a>=hubCount)relaxedDepth[a]-=change*(b<hubCount?1.6:1);
      if(b>=hubCount)relaxedDepth[b]+=change*(a<hubCount?1.6:1);
    }
    for(let i=hubCount;i<relaxedDepth.length;i++){
      const cap=graphPoints[i].depthCap;
      relaxedDepth[i]=Math.max(-cap,Math.min(cap,relaxedDepth[i]+(desiredDepth[i]-relaxedDepth[i])*.035));
    }
  }
  graphPoints.forEach((p,i)=>{
    const z=relaxedDepth[i],q=worldPoint(p.u,p.v,z,p.root,p.key);
    Object.assign(p,{x:q.x,y:q.y,z:q.z,viewZ:z});
  });
  const roots=customerIds.map((_,i)=>i);
  const clusters=customerIds.map((id,i)=>({id,c:[graphPoints[i].u,graphPoints[i].v,rootDepth[i]]}));
  const tipsByCluster=[];
  const names=["한","정","윤","장","임","오","서","신","권","황","안","송","배","강","조","문","백","민","노","심","홍","전","고"];
  const samples=[
    {job:"회사원",consult:"자녀 보장 상담",life:"둘째 출산",contract:"건강보험",countdown:"D-14",promise:"자료 전달"},
    {job:"자영업",consult:"보험 서류 확인",life:"매장 이전",contract:"자동차보험",countdown:"D-30",promise:"다시 연락"},
    {job:"프리랜서",consult:"보장 내역 점검",life:"이사 준비",contract:"운전자보험",countdown:"D-21",promise:"방문 상담"},
    {job:"회사원",consult:"실손 보장 문의",life:"최근 이직",contract:"실손보험",countdown:"D-7",promise:"안부 연락"},
    {job:"자영업",consult:"가족 보장 검토",life:"새로운 사업",contract:"종합보험",countdown:"D-18",promise:"다시 연락"},
    {job:"회사원",consult:"갱신 시기 확인",life:"자녀 입학",contract:"자동차보험",countdown:"D-12",promise:"갱신 안내"},
    {job:"프리랜서",consult:"보장 범위 상담",life:"결혼 준비",contract:"건강보험",countdown:"D-28",promise:"자료 전달"},
    {job:"회사원",consult:"계약 내용 확인",life:"최근 이사",contract:"실손보험",countdown:"D-9",promise:"안부 연락"}
  ];
  function fictional(key,name,relation,i){
    const date=1+(i*3)%25;
    const weekday=["일","월","화","수","목","금","토"][new Date(2026,11,date).getDay()];
    customers[key]={...samples[i%samples.length],name:name+" 고객님",relation,phone:String(2100+i*137),month:"12월",date:String(date),day:weekday+"요일"};
  }
  fictional("han","한","이 고객님 소개",0);
  fictional("nam","남","김 고객님 소개",18);
  fictional("yu","유","한 고객님 소개",19);
  // Keep the measured topology, including isolated faint stars. No artificial
  // rear growth, density tiers, spanning tree or cross-network shortcuts.
  for(let i=0;i<roots.length;i++){tipsByCluster.push([]);graphPoints[roots[i]].cluster=i;}
  for(let j=hubCount;j<graphPoints.length;j++){
    const p=graphPoints[j];let ci=0,best=Infinity;
    for(let i=0;i<roots.length;i++){
      const q=graphPoints[roots[i]],score=Math.hypot(p.u-q.u,p.v-q.v);
      if(score<best){ci=i;best=score;}
    }
    p.cluster=ci;
    // Name only well-defined visible points; no labels on faint rear stars.
    if(p.prominence>.43&&j<244)tipsByCluster[ci].push(j);
  }
  tipsByCluster.forEach(ids=>ids.sort((a,b)=>graphPoints[a].u-graphPoints[b].u));
  for(const [a,b,strength,width,r,g,bBlue,alpha] of traceEdges){
    const p=graphPoints[a],q=graphPoints[b];
    const c={x:(p.x+q.x)*.5,y:(p.y+q.y)*.5,z:(p.z+q.z)*.5};
    const e=[a,b,0,false,c];e.measuredWidth=width;e.ink=[r,g,bBlue,alpha];e.strength=strength;
    graphEdges.push(e);
  }
  // Two representative family links preserve the map's dashed-line convention.
  const familyEdges=graphEdges.filter(e=>!graphPoints[e[0]].root&&!graphPoints[e[1]].root&&e.strength>19&&e.strength<45);
  if(familyEdges.length>12){familyEdges[0][2]=1;familyEdges[12][2]=1;}
  // The signal paths follow the existing graph; never draw a new connection.
  const SIGNAL_SPEED=1.35;
  const signalNeighbors=graphPoints.map(()=>[]);
  const signalLengths=graphEdges.map(([a,b,kind,bridge,c],i)=>{
    const p=graphPoints[a],q=graphPoints[b];
    let length=0,last=p;
    for(let j=1;j<=12;j++){
      const t=j/12,u=1-t;
      const v={x:u*u*p.x+2*u*t*c.x+t*t*q.x,y:u*u*p.y+2*u*t*c.y+t*t*q.y,z:u*u*p.z+2*u*t*c.z+t*t*q.z};
      length+=Math.hypot(v.x-last.x,v.y-last.y,v.z-last.z);last=v;
    }
    signalNeighbors[a].push({to:b,index:i,reverse:false,length,weight:length*(kind?2.5:1)});
    signalNeighbors[b].push({to:a,index:i,reverse:true,length,weight:length*(kind?2.5:1)});
    return length;
  });
  function signalRoute(from,to){
    const n=graphPoints.length,dist=Array(n).fill(Infinity),visited=Array(n).fill(false),prev=Array(n).fill(null);
    dist[from]=0;
    for(let k=0;k<n;k++){
      let i=-1;
      for(let j=0;j<n;j++)if(!visited[j]&&(i<0||dist[j]<dist[i]))i=j;
      if(i<0||!Number.isFinite(dist[i])||i===to)break;
      visited[i]=true;
      for(const edge of signalNeighbors[i])if(dist[i]+edge.weight<dist[edge.to]){
        dist[edge.to]=dist[i]+edge.weight;prev[edge.to]={...edge,from:i};
      }
    }
    const path=[];
    for(let v=to;v!==from&&prev[v];v=prev[v].from)path.push(prev[v]);
    path.reverse();
    if(!path.length||path[0].from!==from)return null;
    let length=0;
    for(const edge of path){edge.start=length;length+=edge.length;edge.end=length;}
    return {path,length,duration:length/SIGNAL_SPEED};
  }
  // Give the smaller branches their own traffic. Select short inbound paths
  // from different sides of each customer hub, preferring as-yet unused edges.
  // The occasional long route remains, but it no longer dominates the motion.
  const covered=new Set();
  const markRoute=route=>{for(const step of route.path)covered.add(step.index);return route;};
  function routeScore(route){
    return route.path.reduce((sum,step)=>sum+(covered.has(step.index)?-.8:1.4)
      +(graphEdges[step.index].strength<50?.45:0),0)
      -Math.abs(route.length-.40)*1.8;
  }
  const inboundPools=roots.map(root=>graphPoints.map((p,i)=>{
    if(p.root||p.cluster!==root||!signalNeighbors[i].length)return null;
    const route=signalRoute(i,root);
    if(!route||route.path.length<2||route.path.length>5||route.length<.18||route.length>.85)return null;
    if(route.path.slice(0,-1).some(step=>graphPoints[step.to].root))return null;
    return route;
  }).filter(Boolean));
  const localPool=[];
  for(let i=hubCount;i<graphPoints.length;i++)for(const a of signalNeighbors[i]){
    if(graphPoints[a.to].root)continue;
    for(const b of signalNeighbors[a.to]){
      if(b.to<=i||graphPoints[b.to].root)continue;
      const route=signalRoute(i,b.to);
      if(!route||route.path.length<2||route.path.length>4||route.length<.16||route.length>.59)continue;
      if(route.path.some(step=>graphPoints[step.to].root))continue;
      localPool.push(route);
    }
  }
  function pickRoute(pool){
    if(!pool.length)return null;
    let best=0;
    for(let i=1;i<pool.length;i++)if(routeScore(pool[i])>routeScore(pool[best]))best=i;
    return markRoute(pool.splice(best,1)[0]);
  }
  const signalRoutes=[];
  // Kim first, then the other regions: nearby stars feed into each name.
  const rootOrder=[1,5,3,2,6,0,4];
  for(let round=0;round<5;round++){
    for(const root of rootOrder){
      const inbound=pickRoute(inboundPools[root]);
      if(inbound)signalRoutes.push(inbound);
      if((root+round)%2===0){const local=pickRoute(localPool);if(local)signalRoutes.push(local);}
    }
    if(round===1||round===3){
      const long=signalRoute(roots[round===1?0:2],roots[round===1?3:1]);
      if(long)signalRoutes.push(markRoute(long));
    }
  }
  for(const [i,route] of signalRoutes.entries())route.pause=.28+(i%4)*.12;
  // Two staggered streams still limit visual noise; they now visit many more
  // starting and ending points instead of repeating seven hub-to-hub routes.
  const signalStreams=[
    {routes:signalRoutes.filter((_,i)=>i%2===0),offset:0},
    {routes:signalRoutes.filter((_,i)=>i%2===1),offset:-.42}
  ];
  for(const stream of signalStreams)stream.cycle=stream.routes.reduce((sum,r)=>sum+r.duration+r.pause,0);

  // All fictional customers have a usable detail view.
  let extra=0;
  clusters.forEach((g,ci)=>{
    const tips=tipsByCluster[ci];
    const contactCount=Math.min(3,tips.length);
    for(let k=0;k<contactCount;k++){
      const index=tips[Math.floor((k+.3)*tips.length/contactCount)];
      const key="contact-"+extra;
      fictional(key,names[extra+1],customers[g.id].name+" 소개",extra+1);
      graphPoints[index].key=key;extra++;
    }
  });
  mapLayer.querySelectorAll(".context-person").forEach(el=>el.remove());
  graphPoints.forEach((p,i)=>{
    if(!p.key)return;
    customerIndices.set(p.key,i);
    const person=document.createElement("button");
    person.type="button";person.className="context-person"+(p.root?" is-hub":" is-contact");
    person.dataset.customer=p.key;
    person.setAttribute("aria-label",customers[p.key].name);
    const avatar=document.createElement("span");avatar.className="context-person-avatar";avatar.setAttribute("aria-hidden","true");
    const label=document.createElement("span");label.textContent=customers[p.key].name;
    person.append(avatar,label);mapLayer.append(person);
    people.push(person);personByIndex.set(i,person);
  });
  const spatialLayout=graphPoints;
  const toolbar=mapLayer.querySelector(".context-map-controls");
  const zoomIn=toolbar.querySelector("[data-map-zoom-in]");
  const zoomOut=toolbar.querySelector("[data-map-zoom-out]");
  const resetView=toolbar.querySelector("[data-map-reset]");
  const panMode=toolbar.querySelector("[data-map-pan]");

  function setCustomer(key) {
    const data = customers[key];
    selected = key;
    selectedIndex = customerIndices.get(key);
    card.querySelector(".context-card-face > strong").textContent = data.name;
    const metas = card.querySelectorAll(".context-card-meta");
    metas[0].textContent = "010 · •••• · " + data.phone;
    metas[1].textContent = "직업 · " + data.job;
    card.querySelector(".context-card-relation").textContent = data.relation;
    scene.querySelector(".context-note-quote").textContent = data.consult;
    scene.querySelector(".context-node-life strong").textContent = data.life;
    scene.querySelector(".context-node-contract strong").textContent = data.contract;
    scene.querySelector(".context-countdown").textContent = data.countdown;
    scene.querySelector(".context-date-tile small").textContent = data.month;
    scene.querySelector(".context-date-tile b").textContent = data.date;
    const promise = scene.querySelector(".context-promise-row strong");
    promise.replaceChildren(document.createTextNode(data.day), document.createElement("br"), document.createTextNode(data.promise));
    scene.querySelector(".context-date-tile").setAttribute("aria-label", data.month + " " + data.date + "일");
    nodeHeights=nodes.map(node=>node.offsetHeight);
  }
  function setMapState(isMap) {
    scene.classList.toggle("is-map",isMap);
    mapLayer.inert = !isMap;
    mapLayer.setAttribute("aria-hidden",String(!isMap));
    card.setAttribute("aria-hidden",String(isMap));
    nodes.forEach(node=>node.setAttribute("aria-hidden", String(isMap)));
    mapBack.hidden = isMap;
    scene.tabIndex = 0;
    hint.textContent = isMap ? "드래그해 시점을 움직이고, 버튼으로 이동하거나 확대해 보세요." : "↔ 눌러 드래그하거나 방향키로 돌려보세요";
  }
  function openCustomer(key, manual) {
    if (mode !== "map") return;
    autoPreview = false;
    setCustomer(key);
    mapView={yaw,pitch,zoom,panX,panY};
    mode = "detail";
    stopSignals();
    startedAt = performance.now();

    resetRotation();
    card.style.opacity = 0;
    nodes.forEach(node=>{node.style.opacity=0;});
    setMapState(false);
    scene.classList.add("is-flying");
    if (manual) mapBack.focus({preventScroll:true});
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }
  function openMap() {
    if (mode !== "detail") return;
    mode = "returning";
    autoPreview = false;
    returnStartedAt = performance.now();
    scene.classList.add("is-flying");
    mapBack.disabled = true;
    resetRotation();
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }
  function finishReturn() {
    mode = "map";
    mapStartedAt = null;
    mapBack.disabled = false;
    setMapState(true);
    yaw=targetYaw=mapView.yaw;pitch=targetPitch=mapView.pitch;zoom=targetZoom=mapView.zoom;panX=targetPanX=mapView.panX;panY=targetPanY=mapView.panY;
    scene.classList.remove("is-flying");
    people.find(p=>p.dataset.customer === selected)?.focus({preventScroll:true});
  }
  mapLayer.hidden = false;
  setMapState(true);
  people.forEach(person => {
    person.addEventListener("pointerenter",()=>{autoPreview=false;});
    person.addEventListener("focus",()=>{autoPreview=false;});
    person.addEventListener("click",()=>openCustomer(person.dataset.customer,true));
  });
  mapBack.addEventListener("click",openMap);

  const positions = [
    { x: -.27, y: -.26, z: .065 },
    { x: .29, y: -.25, z: -.045 },
    { x: -.29, y: .26, z: -.055 },
    { x: .27, y: .28, z: .07 }
  ];
  const anchors = [
    { x: -.18, y: -.085, z: 0 },
    { x: .18, y: -.085, z: 0 },
    { x: -.18, y: .085, z: 0 },
    { x: .18, y: .085, z: 0 }
  ];

  let width = 0;
  let height = 0;
  let cardWidth = 0;
  let cardHeight = 0;
  let nodeHeights = [];
  let frame = 0;
  let startedAt = null;
  let visible = false;
  let previousTime = 0;
  let pointer = null;
  let yaw = 0;
  let pitch = 0;
  let targetYaw = 0;
  let targetPitch = 0;
  let zoom=1,targetZoom=1,panX=0,panY=0,targetPanX=0,targetPanY=0;
  let mapView={yaw:0,pitch:0,zoom:1,panX:0,panY:0};
  let movingMap=false;
  let skyWidth = 0;
  let skyHeight = 0;
  let skyCenterX = 0;
  let skyCenterY = 0;



  const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
  const radians = (degrees) => degrees * Math.PI / 180;
  const outwardDuration = .62;
  const ease = (value) => 1 - (1 - clamp(value, 0, 1)) ** 3;

  function project(point, horizontal, vertical) {
    const x = point.x * width;
    const y = point.y * height;
    const z = point.z * width;
    const ry = radians(horizontal);
    const rx = radians(vertical);
    const turnedX = x * Math.cos(ry) + z * Math.sin(ry);
    const turnedZ = -x * Math.sin(ry) + z * Math.cos(ry);
    const tiltedY = y * Math.cos(rx) - turnedZ * Math.sin(rx);
    const tiltedZ = y * Math.sin(rx) + turnedZ * Math.cos(rx);
    const scale = width * 2.4 / (width * 2.4 - tiltedZ);
    return {
      x: width / 2 + turnedX * scale,
      y: height / 2 + tiltedY * scale
    };
  }

  function curvePoint(start, end, progress) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const inverse = 1 - progress;
    return {
      x: inverse ** 3 * start.x + 3 * inverse ** 2 * progress * (start.x + dx * .78) +
        3 * inverse * progress ** 2 * (end.x - dx * .2) + progress ** 3 * end.x,
      y: inverse ** 3 * start.y + 3 * inverse ** 2 * progress * (start.y + dy * .12) +
        3 * inverse * progress ** 2 * (end.y - dy * .08) + progress ** 3 * end.y
    };
  }

  function drawLine(start, end, progress, color, thickness) {
    const count = 24;
    context.beginPath();
    context.moveTo(start.x, start.y);
    for (let i = 1; i <= count; i++) {
      const point = curvePoint(start, end, i / count * progress);
      context.lineTo(point.x, point.y);
    }
    context.strokeStyle = color;
    context.lineWidth = thickness;
    context.stroke();
  }

  function dot(point, radius, color) {
    context.beginPath();
    context.arc(point.x, point.y, radius, 0, 2 * Math.PI);
    context.fillStyle = color;
    context.fill();
  }

  function drawSignal(start, end, progress) {
    const point = curvePoint(start, end, progress);
    context.save();
    context.shadowColor = "#a77be2";
    context.shadowBlur = 12;
    dot(point, 3.2, "#8552c5");
    context.restore();
    dot(point, 1.3, "#fff");
  }

  // Shared perspective camera: every relationship line and clickable customer uses the
  // same XYZ projection, including the journey to and from the selected customer.
  // The reference is an authored 2.5D composition. Fit its actual image
  // coordinates directly, without re-projecting them through a 3D camera.
  let overviewFitCache=null;
  function mapPlane(p){
    const z=p.viewZ??(p.x*screenZ[0]+p.y*screenZ[1]+p.z*screenZ[2]);
    const k=1-.245*z;
    return {u:p.u??(p.x*screenX[0]+p.y*screenX[1]+p.z*screenX[2])/k,
      v:p.v??(p.x*screenY[0]+p.y*screenY[1]+p.z*screenY[2])/k,z};
  }
  function mapLocal(p,yaw=0,pitch=0){
    const {u,v,z}=mapPlane(p);
    const roll=radians(width<650?-12:0);
    // Front, middle and rear layers move by different amounts. The image
    // stays upright; the interaction is a subtle spatial tilt, not an orbit.
    const sx=u*Math.cos(roll)-v*Math.sin(roll);
    const sy=u*Math.sin(roll)+v*Math.cos(roll);
    return {x:sx+Math.sin(radians(yaw))*(z*.40-sy*.055),
      y:sy+Math.sin(radians(pitch))*(z*.34+sx*.035),z};
  }
  function fitOverview(){
    if(overviewFitCache&&overviewFitCache.width===width&&overviewFitCache.height===height)return overviewFitCache;
    const p=spatialLayout.map(n=>mapLocal(n)),minX=Math.min(...p.map(n=>n.x)),maxX=Math.max(...p.map(n=>n.x)),minY=Math.min(...p.map(n=>n.y)),maxY=Math.max(...p.map(n=>n.y));
    const maxW=width*(width>=650?.95:width<=500?1.19:.90);
    const guide=mapLayer.querySelector(".context-map-guide");
    const controls=mapLayer.querySelector(".context-map-controls");
    const sceneRect=scene.getBoundingClientRect();
    const top=guide.getBoundingClientRect().bottom-sceneRect.top+Math.max(12,height*.018);
    const bottom=controls.getBoundingClientRect().top-sceneRect.top-Math.max(12,height*.018);
    const usable=bottom-top;
    const safe=usable>height*.25;
    const maxH=safe?Math.min(usable,height*(width>=650?.76:width<=500?.60:.70)):height*.59;
    const radius=Math.min(maxW/(maxX-minX),maxH/(maxY-minY));
    const centerOffset=safe?(top+bottom-height)*.5:0;
    return overviewFitCache={width,height,radius,offsetX:-(minX+maxX)*.5*radius,offsetY:-(minY+maxY)*.5*radius+centerOffset};
  }
  let signalProjection=null,signalFrame=0,signalClock=0,signalLastTime=0,signalPaintTime=0;
  const lowMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
  function stopSignals(){
    if(signalFrame)cancelAnimationFrame(signalFrame);
    signalFrame=0;signalLastTime=0;signalPaintTime=0;
    canvas.dataset.signalState="paused";
    context.clearRect(0,0,width,height);
  }
  function signalPoint(route,distance){
    const clamped=Math.max(0,Math.min(route.length,distance));
    const step=route.path.find(e=>clamped<=e.end)||route.path[route.path.length-1];
    const local=clamp((clamped-step.start)/Math.max(step.length,.0001),0,1);
    const t=step.reverse?1-local:local,u=1-t;
    const {points,curves,focal,spatial}=signalProjection;
    const [a,b]=graphEdges[step.index],p=points[a],q=points[b],c=curves[step.index];
    // Perspective-correct sampling of the exact same 3D quadratic curve.
    // The fallback canvas renderer uses the regular projected quadratic.
    const weight=v=>spatial?1-Math.min(focal*.66,v.z)/focal:1;
    const w0=u*u*weight(p),w1=2*u*t*weight(c),w2=t*t*weight(q);
    const w=w0+w1+w2||1;
    return {x:(p.x*w0+c.x*w1+q.x*w2)/w-skyCenterX+width*.5,
      y:(p.y*w0+c.y*w1+q.y*w2)/w-skyCenterY+height*.5,d:p.d+(q.d-p.d)*t};
  }
  function paintSignals(now){
    signalFrame=0;
    if(!visible||document.hidden||mode!=="map"||!signalProjection){stopSignals();return;}
    if(signalLastTime)signalClock+=Math.min(.08,(now-signalLastTime)/1000)*(lowMotion.matches?.72:1);
    signalLastTime=now;
    // Draw just two short trails on this canvas, not the entire WebGL graph.
    const interval=width<650?1000/45:1000/60;
    if(now-signalPaintTime>=interval-2){
      signalPaintTime=now;
      context.clearRect(0,0,width,height);
      context.lineCap="round";context.lineJoin="round";
      for(const stream of (lowMotion.matches?signalStreams.slice(0,1):signalStreams)){
        if(!stream.cycle)continue;
        const elapsed=signalClock+stream.offset;
        if(elapsed<0)continue;
        let phase=elapsed%stream.cycle,route=null;
        for(const next of stream.routes){
          if(phase<next.duration+next.pause){if(phase<=next.duration)route=next;break;}
          phase-=next.duration+next.pause;
        }
        if(!route)continue;
        const progress=phase*SIGNAL_SPEED;
        const tail=.15; // a distinct comet-like trail without bloom
        const envelope=Math.min(1,phase/.065,(route.duration-phase)/.095);
        const head=signalPoint(route,progress);
        const opacity=clamp(envelope,0,1)*(.88+head.d*.12);
        if(opacity<=0)continue;
        for(let j=0;j<7;j++){
          const before=signalPoint(route,progress-tail*(1-j/7));
          const after=signalPoint(route,progress-tail*(1-(j+1)/7));
          if(Math.hypot(after.x-before.x,after.y-before.y)<.15)continue;
          const t=j/6;
          const r=Math.round(193+62*t),g=Math.round(158+87*t),b=Math.round(238+17*t);
          context.strokeStyle="rgba("+r+","+g+","+b+","+opacity*(.18+t*.82)+")";
          context.lineWidth=1.5+t*1.65;
          context.beginPath();context.moveTo(before.x,before.y);context.lineTo(after.x,after.y);context.stroke();
        }
        // No separate moving circle: the brighter front of the trail
        // is the signal itself.
      }
    }
    signalFrame=requestAnimationFrame(paintSignals);
  }
  function startSignals(){
    if(!signalFrame&&visible&&!document.hidden&&mode==="map"&&signalProjection){canvas.dataset.signalState="running";signalFrame=requestAnimationFrame(paintSignals);}
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stopSignals();else startSignals();});
  lowMotion.addEventListener?.("change",()=>{stopSignals();startSignals();});
  function drawPeopleMap(horizontal, vertical, travel, detail) {
    skyContext.clearRect(0,0,skyWidth,skyHeight);
    const focal=Math.max(width*1.72,height*1.12);
    const view=detail?mapView:{yaw:horizontal,pitch:vertical,zoom,panX,panY};
    const fit=fitOverview(),objectRadius=fit.radius;
    const zFactor=1+(view.zoom-1)*(1-travel);
    const target=spatialLayout[selectedIndex]||spatialLayout[0];
    const targetLocal=mapLocal(target,view.yaw,view.pitch);
    const fade=1-travel*.88;
    function projectWorld(p){
      const local=mapLocal(p,view.yaw,view.pitch);
      const offsetX=view.panX*width+fit.offsetX*view.zoom;
      const offsetY=view.panY*height+fit.offsetY*view.zoom;
      const mapX=skyCenterX+local.x*objectRadius*view.zoom+offsetX;
      const mapY=skyCenterY+local.y*objectRadius*view.zoom+offsetY;
      const detailX=skyCenterX+(local.x-targetLocal.x)*objectRadius*1.40;
      const detailY=skyCenterY+(local.y-targetLocal.y)*objectRadius*1.40;
      return {x:mapX+(detailX-mapX)*travel,y:mapY+(detailY-mapY)*travel,
        z:local.z*objectRadius,d:clamp(.53+local.z*.70,.08,.84),scale:zFactor,root:!!p.root,named:!!p.key,supplemental:p.supplemental||0,prominence:p.prominence??.30,radius:p.radius,ink:p.ink};
    }
    const activePoints=spatialLayout;
    const activeEdges=graphEdges;
    const points=activePoints.map(projectWorld);
    // Use the same exact screen-space centerline for the live signal.
    const curves=activeEdges.map(([a,b])=>({x:(points[a].x+points[b].x)*.5,y:(points[a].y+points[b].y)*.5,z:(points[a].z+points[b].z)*.5,d:(points[a].d+points[b].d)*.5}));
    const spatial=window.Persnapse3D;
    if(!detail)signalProjection={points,curves,focal,spatial:false};
    // Keep the existing 3D glass card renderer, but the constellation uses
    // the clean image-matched Canvas layer.
    if(spatial)spatial.renderGraph({points:[],edges:[],curves:[],fade,skyWidth,skyHeight,focal,travel,detail,selectedIndex});
    const orderedEdges=activeEdges.map((e,i)=>({e,i,depth:(points[e[0]].d+points[e[1]].d)*.5})).sort((a,b)=>a.depth-b.depth);
    const pixelScale=objectRadius/traceUnit*clamp(zFactor,.65,2.6);
    const rgba=(ink,opacity=1)=>`rgba(${ink[0]},${ink[1]},${ink[2]},${clamp(ink[3]*opacity,0,1)})`;
    for(const {e} of orderedEdges){
      const [a,b,type]=e,p=points[a],q=points[b];
      // Measured brightness is already the depth cue: never multiply it by
      // a second artificial front/back luminance gradient.
      skyContext.strokeStyle=rgba(e.ink,fade);
      skyContext.lineWidth=Math.max(.32,e.measuredWidth*pixelScale);
      skyContext.lineCap="round";
      if(type)skyContext.setLineDash([3*pixelScale,4*pixelScale]);
      skyContext.beginPath();skyContext.moveTo(p.x,p.y);skyContext.lineTo(q.x,q.y);skyContext.stroke();
      if(type)skyContext.setLineDash([]);
    }
    const sorted=points.map((p,i)=>({p,i})).sort((a,b)=>a.p.z-b.p.z);
    const shownLabels=[];
    sorted.slice().reverse().forEach(({p,i})=>{
      const person=personByIndex.get(i);
      if(!person)return;
      const sx=p.x-skyCenterX+width*.5,sy=p.y-skyCenterY+height*.5;
      const scale=clamp((p.root?.78:.66)+p.d*.44,.64,1.32)*clamp(Math.sqrt(zFactor),.85,1.26);
      const shown=sx>12&&sx<width-12&&sy>height*.11&&sy<height*.92;
      const eligible=p.root||zFactor>1.45;
      const clear=shownLabels.every(([x,y])=>Math.abs(x-sx)>85||Math.abs(y-sy)>34);
      const label=shown&&eligible&&clear&&(width>500||sx>34&&sx<width-34);
      if(label)shownLabels.push([sx,sy]);
      person.style.left=sx+"px";person.style.top=sy+"px";
      person.style.transform="translate(-50%,-50%) scale("+scale+")";
      person.style.zIndex=String(3+Math.round(p.d*18));
      person.style.opacity=detail?String(Math.max(0,1-travel*(i===selectedIndex?1.25:1.8))):String(.60+p.d*.40);
      person.firstElementChild.style.filter="none";
      person.classList.toggle("has-label",label);
      person.classList.toggle("outside-view",!shown);
      person.tabIndex=shown&&!detail?0:-1;
    });
    sorted.forEach(({p,i})=>{
      if(detail&&i===selectedIndex)return;
      const radius=Math.max(.45,p.radius*pixelScale);
      // Reference has crisp cores, and a restrained halo only at the seven hubs.
      if(p.root){
        const rim=skyContext.createRadialGradient(p.x,p.y,radius*.78,p.x,p.y,radius*2.65);
        rim.addColorStop(0,rgba(p.ink,fade*.18));rim.addColorStop(1,rgba(p.ink,0));
        skyContext.fillStyle=rim;skyContext.fillRect(p.x-radius*2.7,p.y-radius*2.7,radius*5.4,radius*5.4);
      }
      skyContext.fillStyle=rgba(p.ink,fade);
      skyContext.beginPath();skyContext.arc(p.x,p.y,radius,0,Math.PI*2);skyContext.fill();
    });
    return {x:points[selectedIndex].x-skyCenterX+width*.5,y:points[selectedIndex].y-skyCenterY+height*.5};
  }

  function draw(time) {
    frame = 0;
    if (!visible || !width || !height) return;
    const dt = Math.min(64, Math.max(0,time - (previousTime || time)));
    previousTime = time;
    const smoothing = 1 - Math.exp(-dt / 100);
    yaw += (targetYaw-yaw)*smoothing;
    pitch += (targetPitch-pitch)*smoothing;
    zoom+=(targetZoom-zoom)*smoothing;panX+=(targetPanX-panX)*smoothing;panY+=(targetPanY-panY)*smoothing;
    if (mode === "map") {
      if (mapStartedAt === null) mapStartedAt = time;
      drawPeopleMap(yaw,pitch,0,false);
      if(window.Persnapse3D){window.Persnapse3D.renderCard({alpha:0});window.Persnapse3D.draw();}
      startSignals();

      if (!frame && (mode!=="map" || Math.abs(yaw-targetYaw)>.03 || Math.abs(pitch-targetPitch)>.03 || Math.abs(zoom-targetZoom)>.001 || Math.abs(panX-targetPanX)>.0005 || Math.abs(panY-targetPanY)>.0005)) frame=requestAnimationFrame(draw);
      return;
    }
    if (startedAt===null) startedAt=time;
    const seconds=Math.max(0,(time-startedAt)/1000);
    const horizontal = yaw;
    const vertical = pitch;

    const returning = mode === "returning";
    const duration = .95;
    const returnProgress = returning ? clamp((time-returnStartedAt)/800,0,1) : 0;
    if (returning && returnProgress >= 1) {
      finishReturn();
      scene.classList.remove("is-flying");
      context.clearRect(0,0,width,height);
      drawPeopleMap(yaw,pitch,0,false);
      if(window.Persnapse3D){window.Persnapse3D.renderCard({alpha:0});window.Persnapse3D.draw();}
      startSignals();
      return;
    }
    const travel=returning ? 1-ease(returnProgress) : ease(seconds/duration);
    const cardProgress=returning ? 1-ease(clamp(returnProgress/.82,0,1)) : ease((seconds-.18)/.77);
    const cardAlpha=returning ? 1-ease(clamp((returnProgress-.12)/.78,0,1)) : ease((seconds-.25)/.48);
    const location=drawPeopleMap(horizontal*(1-travel*.78),vertical*(1-travel*.78),travel,true);
    const desktop=width>=650;
    const detailWidth=Math.min(width,1120);
    const cx=location.x+(desktop?-.16:0)*detailWidth*travel;
    const cy=location.y+(desktop?0:width<=500?-.20:-.16)*height*travel;
    const dx=cx-width*.5,dy=cy-height*.5;
    const cardScale=.16+.84*cardProgress;
    card.style.transform="translate(-50%,-50%) translate("+dx+"px,"+dy+"px) scale("+cardScale+") rotateX("+(4+vertical)+"deg) rotateY("+(-8+horizontal)+"deg) rotateZ(-2deg)";
    card.style.opacity=cardAlpha;
    card.style.setProperty("--holo-x",clamp(56+horizontal*1.65,8,92)+"%");
    card.style.setProperty("--holo-y",clamp(38-vertical*1.9,8,92)+"%");
    if (!returning && seconds>duration) scene.classList.remove("is-flying");
    context.clearRect(0,0,width,height);
    context.lineCap="round";
    // Recorded context fans out from behind the selected person's identity.
    const gapY=Math.max(.155,Math.min(.20,(Math.max(...nodeHeights,72)+14)/height));
    const layouts=desktop ?
      [.75,.79,.75,.79].map((x,index)=>({x,y:.49+(index-1.5)*gapY})) :
      [{x:.25,y:width<=500?.60:.62},{x:.75,y:width<=500?.60:.62},{x:.25,y:width<=500?.81:.80},{x:.75,y:width<=500?.81:.80}];
    nodes.forEach((node,index)=>{
      const layout=layouts[index];
      const elapsed=seconds-1.00-.18*index;
      const entering=ease(elapsed/.72);
      const depart=returning?1-ease(returnProgress):1;
      const unfold=entering*depart;
      const endX=width*.5+(layout.x-.5)*detailWidth+horizontal*(index%2?-.7:.6);
      const endY=layout.y*height-vertical*.6;
      const x=cx+(endX-cx)*unfold;
      const y=cy+(endY-cy)*unfold;
      const scale=.72+.28*unfold;
      node.style.left=x+"px";
      node.style.top=y+"px";
      node.style.zIndex=unfold<.78?"1":"3";
      node.style.transform="translate(-50%,-50%) scale("+scale+") rotateX("+(vertical*.18)+"deg) rotateY("+(horizontal*.17)+"deg)";
      node.style.opacity=entering*depart;
      // A quiet attachment line preserves the relationship between the identity and its context.
      // The route begins under the identity; on phones it approaches the panes from the center gap.
      if(unfold>.12){
        const nW=node.offsetWidth*scale;
        const a=cardAlpha*unfold*.62;
        const startX=desktop?cx+cardWidth*cardScale*.39:cx;
        const startY=desktop?cy:cy+cardHeight*cardScale*.43;
        const end=desktop?{x:x-nW*.5,y}:{x:x+(index%2?-1:1)*nW*.5,y};
        const junction=desktop?{x:startX+(end.x-startX)*.45,y:cy}:{x:cx,y:end.y};
        context.strokeStyle="rgba(179,151,215,"+a+")";
        context.lineWidth=1;
        context.beginPath();
        context.moveTo(startX,startY);
        if(desktop)context.bezierCurveTo(junction.x,startY,junction.x,end.y,end.x,end.y);
        else {context.lineTo(junction.x,junction.y);context.lineTo(end.x,end.y);}
        context.stroke();
        context.fillStyle="rgba(213,190,244,"+a+")";
        context.beginPath();context.arc(end.x,end.y,2,0,Math.PI*2);context.fill();
      }
    });
    const spatial=window.Persnapse3D;
    if(spatial){
      spatial.renderCard({x:skyCenterX+dx,y:skyCenterY+dy,w:cardWidth,h:cardHeight,scale:cardScale,alpha:cardAlpha,pitch:4+vertical,yaw:-8+horizontal,roll:-2});
      spatial.draw();
    }

    if(returning || seconds<3 || Math.abs(yaw-targetYaw)>.03 || Math.abs(pitch-targetPitch)>.03) frame=requestAnimationFrame(draw);
  }

  function resize() {
    width = scene.clientWidth;
    height = scene.clientHeight;
    overviewFitCache=null;
    cardWidth = card.offsetWidth;
    cardHeight = card.offsetHeight;
    nodeHeights=nodes.map(node=>node.offsetHeight);
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const avatar = people[0]?.querySelector(".context-person-avatar");
    mapAvatarOffset = avatar ? people[0].offsetHeight * .5 - avatar.offsetTop - avatar.offsetHeight * .5 : 12;
    const skyRect = sky.getBoundingClientRect();
    const sceneRect = scene.getBoundingClientRect();
    skyCenterX = sceneRect.left - skyRect.left + width * .5;
    skyCenterY = sceneRect.top - skyRect.top + height * .5;
    const nextSkyWidth = sky.clientWidth;
    const nextSkyHeight = sky.clientHeight;
    if (nextSkyWidth !== skyWidth || nextSkyHeight !== skyHeight) {
      skyWidth = nextSkyWidth;
      skyHeight = nextSkyHeight;
      if (skyWidth && skyHeight) {
        const skyScale = Math.min(window.devicePixelRatio || 1, 1.5);
        sky.width = Math.round(skyWidth * skyScale);
        sky.height = Math.round(skyHeight * skyScale);
        skyContext.setTransform(skyScale, 0, 0, skyScale, 0, 0);
        // Graph topology is fixed; viewport changes only its projection.
      }
    }
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }

  function wake(){if(visible&&!frame)frame=requestAnimationFrame(draw);}
  function resetRotation(){
    pointer=null;
    if(mode!=="map"){yaw=targetYaw=0;pitch=targetPitch=0;}
    wake();
  }
  function changeZoom(factor){
    if(mode!=="map")return;
    targetZoom=clamp(targetZoom*factor,.68,3.4);
    zoomIn.disabled=targetZoom>=3.4;zoomOut.disabled=targetZoom<=.68;
    wake();
  }
  function resetMap(){
    targetYaw=0;targetPitch=0;targetZoom=1;targetPanX=targetPanY=0;
    zoomIn.disabled=zoomOut.disabled=false;
    movingMap=false;panMode.setAttribute("aria-pressed","false");panMode.textContent="이동";scene.classList.remove("is-pan");
    wake();
  }
  zoomIn.addEventListener("click",()=>changeZoom(1.25));
  zoomOut.addEventListener("click",()=>changeZoom(.8));
  resetView.addEventListener("click",resetMap);
  panMode.addEventListener("click",()=>{
    movingMap=!movingMap;panMode.setAttribute("aria-pressed",String(movingMap));
    scene.classList.toggle("is-pan",movingMap);panMode.textContent=movingMap?"이동 중":"이동";
  });
  scene.addEventListener("wheel",event=>{
    if(mode!=="map"||!event.shiftKey)return;
    event.preventDefault();changeZoom(Math.exp(-event.deltaY*.0015));
  },{passive:false});
  scene.addEventListener("pointerdown",event=>{
    if(mode==="returning"||event.target.closest("button")||!event.isPrimary||(event.pointerType==="mouse"&&event.button!==0))return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,yaw,pitch,panX,panY,move:mode==="map"&&(movingMap||event.shiftKey)};
    scene.setPointerCapture(event.pointerId);
  });
  scene.addEventListener("pointermove",event=>{
    if(!pointer||pointer.id!==event.pointerId||mode==="returning")return;
    if(event.pointerType==="mouse"&&!(event.buttons&1)){resetRotation();return;}
    if(pointer.move){
      targetPanX=clamp(pointer.panX+(event.clientX-pointer.x)/Math.max(1,width),-1.8,1.8);
      targetPanY=clamp(pointer.panY+(event.clientY-pointer.y)/Math.max(1,height),-1.5,1.5);
    }else{
      targetYaw=clamp(pointer.yaw+(event.clientX-pointer.x)*(mode==="map"?.10:.34),mode==="map"?-18:-26,mode==="map"?18:26);
      targetPitch=clamp(pointer.pitch-(event.clientY-pointer.y)*(mode==="map"?.09:.28),mode==="map"?-14:-10,mode==="map"?14:10);
    }
    wake();
  });
  scene.addEventListener("pointerup",resetRotation);
  scene.addEventListener("pointercancel",resetRotation);
  scene.addEventListener("lostpointercapture",resetRotation);
  scene.addEventListener("keydown",event=>{
    if(event.target.closest("button")||mode==="returning")return;
    const directions={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,8],ArrowDown:[0,-8]};
    if(mode==="map"&&(event.key==="+"||event.key==="="||event.key==="-")){event.preventDefault();changeZoom(event.key==="-"?.8:1.25);return;}
    if(event.key==="Escape"){event.preventDefault();if(mode==="map")resetMap();else openMap();return;}
    const offset=directions[event.key];if(!offset)return;
    event.preventDefault();
    if(mode==="map"&&event.shiftKey){targetPanX=clamp(targetPanX+offset[0]*.008,-1.8,1.8);targetPanY=clamp(targetPanY+offset[1]*.012,-1.5,1.5);}
    else{targetYaw=clamp(targetYaw+offset[0],mode==="map"?-18:-30,mode==="map"?18:30);targetPitch=clamp(targetPitch+offset[1],mode==="map"?-14:-12,mode==="map"?14:12);}
    wake();
  });

  card.style.opacity = 0;
  nodes.forEach((node) => { node.style.opacity = 0; });
  window.addEventListener("persnapse-spatial-ready",()=>{if(visible&&!frame)frame=requestAnimationFrame(draw);});
  new ResizeObserver(resize).observe(scene);
  window.addEventListener("resize",wake,{passive:true});
  const header = document.querySelector(".site-header");
  if (showcase && header) {
    const fitViewport = () => showcase.style.setProperty("--context-header-height", header.offsetHeight + "px");
    fitViewport();
    new ResizeObserver(fitViewport).observe(header);
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !frame) frame = requestAnimationFrame(draw);
    else if (!visible) {
      if(frame)cancelAnimationFrame(frame);
      frame = 0;
      stopSignals();
    }
  });
  observer.observe(scene);
})();
