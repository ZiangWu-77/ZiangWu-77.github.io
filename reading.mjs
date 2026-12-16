// Stable topic IDs also form the note permalinks and draft keys.
const song = 'https://yang-song.net/blog/2021/score/';
const sde = 'https://arxiv.org/pdf/2011.13456';
const intro = 'https://arxiv.org/pdf/2606.31576v1';
const flow = 'https://arxiv.org/pdf/2209.03003';
const book = 'Winther 等 · 生成模型中的随机微分方程';
export const weeks = [
  {
    title: '分数匹配与朗之万采样', short: '分数匹配',
    materials: [['Yang Song 的博客', song], ['Score-SDE §§2–4', sde]],
    topics: [
      ['score', '为什么求 Score 时可以绕过配分函数 $Z(\\theta)$？', ['Yang Song · The score function, score-based models, and score matching', song]],
      ['implicit-score-matching', '分部积分如何消去未知的数据分数？', ['Hyvärinen · Estimation of Non-Normalized Statistical Models by Score Matching，定理 1', 'https://jmlr.org/papers/v6/hyvarinen05a.html']],
      ['denoising-score-matching', '去噪分数匹配与直接匹配加噪分布的 Score 为何等价？', ['Song 等 · Score-SDE，§2.1 与 §3.3', sde+'#page=2'], [book+'，§7.2', intro+'#page=15']],
      ['langevin', '朗之万动力学在什么条件下会收敛到目标分布？', ['Yang Song · Langevin dynamics', song]]
    ]
  },
  {
    title: '随机微分方程与 Fokker–Planck 方程', short: '随机微分方程',
    materials: [['Winther 等 · SDE 讲义 §§2–4', intro+'#page=2']],
    topics: [
      ['ito', 'Itô 引理中的二阶项从哪里来？', [book+'，§2', intro+'#page=2']],
      ['fokker-planck', '从连续性方程到 Fokker–Planck 方程，扩散项如何出现？', [book+'，§§3–4 与附录 C', intro+'#page=4']],
      ['reverse-sde', '时间反演时，漂移项为什么会多出一个 Score？', ['Song 等 · Score-SDE，§3.2', sde+'#page=4'], [book+'，附录 B', intro+'#page=23']],
      ['probability-flow', '概率流 ODE 和 SDE 为什么能共享每一时刻的边缘分布？', ['Song 等 · Score-SDE，§4.3 与附录 D', sde+'#page=6']]
    ]
  },
  {
    title: '流匹配与最优传输', short: '流匹配与最优传输',
    materials: [['SDE 讲义 §7.3', intro+'#page=16'], ['Rectified Flow', flow]],
    topics: [
      ['conditional-flow', '如何对条件速度场取期望，得到边缘速度场？', [book+'，§7.3', intro+'#page=16']],
      ['coupling', '独立耦合下，为什么一步平方损失回归容易得到模糊的均值？', ['Liu 等 · Flow Straight and Fast，§2', flow+'#page=3']],
      ['transport', '直线轨迹和 Benamou–Brenier 动态最优传输有什么联系？', ['Liu 等 · Rectified Flow 的直线性与传输代价', flow]]
    ]
  },
  {
    title: '路径空间与变分下界', short: '路径空间与变分下界',
    materials: [['SDE 讲义 §5.2 与附录 E', intro+'#page=10']],
    topics: [
      ['path-kl', 'Girsanov 定理如何联系漂移的变化与路径空间的 KL 散度？', [book+'，附录 E.1', intro+'#page=29']],
      ['sde-elbo', '从离散 DDPM 的 ELBO 到连续时间的 SDE ELBO，如何取极限？', [book+'，§7.1 与附录 E', intro+'#page=14'], ['Ho 等 · Denoising Diffusion Probabilistic Models', 'https://arxiv.org/abs/2006.11239']],
      ['distillation', '用正向或反向 KL 做蒸馏，分别在惩罚什么？', [book+'，§5.2 与附录 E', intro+'#page=10']]
    ]
  }
];
export const topics = weeks.flatMap(w => w.topics);
