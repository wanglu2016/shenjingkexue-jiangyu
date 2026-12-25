(function(){
 var P=[['index.html','疆域'],['guoying.html','果蝇全脑'],['piceng.html','人脑皮层'],['dianji.html','电极下'],['shu.html','数'],['guanyu.html','关于']];
 var here=(location.pathname.split('/').pop()||'index.html');
 var h='<div class="wrap wide"><a class="brand" href="index.html">神经科学疆域图</a>';
 for(var i=0;i<P.length;i++) h+='<a href="'+P[i][0]+'"'+(P[i][0]===here?' class="on"':'')+'>'+P[i][1]+'</a>';
 document.write('<nav class="top">'+h+'</div></nav>');
})();
