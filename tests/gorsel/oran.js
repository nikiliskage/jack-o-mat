// Geliştirme önizlemesi: dört kazanma oranı seviyesini yan yana gösterir.
import { oranGoster } from '../../js/efektler.js';
import { oranSeviyesi } from '../../js/istatistik.js';

[[30, 'o1'], [45, 'o2'], [62, 'o3'], [85, 'o4']].forEach(([oran, id]) => {
  oranGoster(document.getElementById(id), oran, oranSeviyesi(oran, 20));
});
