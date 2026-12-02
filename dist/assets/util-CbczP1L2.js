import{p as y}from"./index-Cpuqt1Cf.js";const g=[{id:"understanding-ppo",slug:"understanding-ppo",title:"Understanding Proximal Policy Optimization",date:"2025-03-15",tags:["Reinforcement Learning","Policy Gradient","PPO"],description:"A deep dive into the PPO algorithm — from policy gradients to clipped surrogate objectives and practical implementation details.",content:`## Understanding Proximal Policy Optimization (PPO)

PPO is one of the most widely used reinforcement learning algorithms. This note breaks down the key ideas.

### Background: Policy Gradient Methods

Policy gradient methods optimize a parameterized policy $\\pi_\\theta(a|s)$ by estimating the gradient of the expected return:

$$\\nabla_\\theta J(\\theta) = \\mathbb{E}[\\nabla_\\theta \\log \\pi_\\theta(a|s) \\cdot A(s, a)]$$

where $A(s, a)$ is the advantage function.

### The Problem with Vanilla Policy Gradients

- **Large updates** can destroy a good policy
- **Sample efficiency** is poor
- No guarantee of monotonic improvement

### TRPO: The Precursor

TRPO constrains the KL divergence between old and new policies. Effective but computationally expensive due to conjugate gradient optimization.

### PPO: Clipped Surrogate Objective

PPO simplifies TRPO with a clipped objective:

\`\`\`
L_CLIP(θ) = E[min(r_t(θ) · A_t, clip(r_t(θ), 1-ε, 1+ε) · A_t)]
\`\`\`

where \`r_t(θ) = π_θ(a|s) / π_θ_old(a|s)\` is the probability ratio.

### Key Hyperparameters

| Parameter | Typical Value | Effect |
|-----------|--------------|--------|
| ε (clip range) | 0.1 - 0.2 | Controls update size |
| Learning rate | 3e-4 | Step size |
| GAE λ | 0.95 | Bias-variance tradeoff |
| Epochs per update | 3 - 10 | Reuse of collected data |

### Implementation Tips

1. **Normalize advantages** within each minibatch
2. **Use GAE** (Generalized Advantage Estimation) for lower variance
3. **Entropy bonus** prevents premature convergence
4. **Value function clipping** stabilizes training

### References

- Schulman et al., "Proximal Policy Optimization Algorithms" (2017)
- Stable-Baselines3 implementation`},{id:"yolo-notes",slug:"yolo-notes",title:"YOLO Object Detection — Architecture Notes",date:"2024-11-20",tags:["Computer Vision","Object Detection","YOLO"],description:"Notes on the YOLO family of object detectors, from YOLOv1 through YOLOv8, covering architectural evolution and deployment strategies.",content:`## YOLO: You Only Look Once

Notes on the evolution of the YOLO family of real-time object detectors.

### YOLOv1 (2016)

- Single-shot detection: divides image into S×S grid
- Each cell predicts B bounding boxes + confidence + C class probabilities
- Revolutionary speed but limited accuracy

### YOLOv3 (2018)

- Feature Pyramid Network (FPN) for multi-scale detection
- Darknet-53 backbone
- Binary cross-entropy for multi-label classification

### YOLOv5 (2020)

- PyTorch-native implementation (Ultralytics)
- Automatic anchor computation
- Mosaic data augmentation
- Much easier to train and deploy

### YOLOv8 (2023)

- Anchor-free detection head
- Decoupled head (separate classification and regression)
- Task-specific heads: detection, segmentation, pose, classification
- State-of-the-art speed/accuracy tradeoff

### Deployment Considerations

- **TensorRT** for NVIDIA GPU inference
- **ONNX Runtime** for cross-platform deployment
- **TFLite** for mobile and edge devices
- **OpenVINO** for Intel hardware

### Key Takeaway

YOLO's evolution shows the trend from hand-crafted components (anchors, NMS) toward learned, end-to-end architectures.`},{id:"graph-neural-networks",slug:"graph-neural-networks",title:"Graph Neural Networks — A Primer",date:"2025-01-10",tags:["Graph Neural Networks","Deep Learning","GNN"],description:"An introduction to graph neural networks covering message passing, common architectures (GCN, GAT, GraphSAGE), and applications in spatial data.",content:`## Graph Neural Networks

A primer on GNNs and their application to non-Euclidean data.

### Why Graphs?

Many real-world systems are naturally represented as graphs:
- Social networks
- Molecular structures
- Transportation networks
- Terrain and geological maps

CNNs operate on regular grids. GNNs generalize convolution to arbitrary graph structures.

### Message Passing Framework

Most GNNs follow the message passing paradigm:

1. **Aggregate**: Collect messages from neighbors
2. **Update**: Combine aggregated message with node's own features
3. **Repeat**: Stack multiple layers for multi-hop reasoning

### Common Architectures

**GCN (Graph Convolutional Network)**
- Spectral approach simplified to spatial
- Simple mean aggregation with normalization

**GAT (Graph Attention Network)**
- Learned attention weights over neighbors
- Different neighbors contribute differently

**GraphSAGE**
- Sampling-based approach for large graphs
- Inductive: can generalize to unseen nodes

### Applications in My Research

- **Landslide susceptibility**: Terrain units as nodes, geological adjacency as edges
- **Environmental monitoring**: Sensor networks as spatial graphs

### Tools

- PyTorch Geometric
- DGL (Deep Graph Library)
- NetworkX (graph construction and analysis)`},{id:"neurips-reading",slug:"neurips-reading",title:"NeurIPS 2024 Reading Notes",date:"2024-12-20",tags:["Conference","NeurIPS","Reading Notes"],description:"Selected reading notes from NeurIPS 2024 papers on reinforcement learning, graph learning, and foundation models.",content:`## NeurIPS 2024 — Selected Reading Notes

Key papers and takeaways from NeurIPS 2024.

### Theme 1: Foundation Models Meet RL

Several papers explored using LLM/VLM representations for RL:
- Pre-trained vision encoders as state representations
- Language-conditioned reward shaping
- Foundation models as world models

### Theme 2: Graph Learning at Scale

- New sampling strategies for billion-node graphs
- Graph transformers competing with message-passing GNNs
- Temporal graph networks for dynamic systems

### Theme 3: AI for Science

- Growing track on ML for earth sciences
- Climate modeling with neural operators
- Molecular property prediction improvements

### Papers to Read in Detail

- [ ] "Scaling Graph Neural Networks to Billion Nodes"
- [ ] "Language-Guided Reinforcement Learning"
- [ ] "Neural Operators for Climate Downscaling"
- [ ] "Efficient Fine-tuning of Foundation Models for Robotics"

### Personal Takeaways

1. The gap between foundation models and RL is closing rapidly
2. Graph learning is moving toward transformer-like architectures
3. AI for science is becoming a first-class research area`},{id:"meta-learning",slug:"meta-learning",title:"Meta Learning — Learning to Learn",date:"2025-02-05",tags:["Meta Learning","Few-Shot Learning","MAML"],description:"Notes on meta-learning approaches including MAML, Prototypical Networks, and their applications in few-shot learning scenarios.",content:`## Meta Learning: Learning to Learn

Meta-learning algorithms learn how to learn efficiently from limited data.

### Core Idea

Instead of learning a single task, learn a learning algorithm that can quickly adapt to new tasks from few examples.

### Key Approaches

**MAML (Model-Agnostic Meta-Learning)**
- Learns an initialization that can be fine-tuned in few gradient steps
- Task-agnostic: works with any differentiable model
- Inner loop: task-specific adaptation
- Outer loop: meta-parameter optimization

**Prototypical Networks**
- Learn an embedding space where classification is nearest-neighbor
- Class prototype = mean of support set embeddings
- Simple and effective for few-shot classification

**Matching Networks**
- Attention-based approach over support set
- Contextual embeddings using bi-LSTM

### Applications

- Few-shot image classification
- Quick robot adaptation
- Drug discovery with limited data
- Low-resource NLP

### Challenges

- Task distribution design
- Computational cost of bi-level optimization
- Generalization to out-of-distribution tasks

### Connection to My Research

Meta-learning could enable RL agents to quickly adapt to new environments — relevant to sim-to-real transfer in my navigation work.`}],w=[{id:"lipinet-hcr",title:"Rethinking Handwritten Character Recognition",authors:["Ashim Shrestha","..."],venue:"NeurIPS 2026",year:2026,status:"Submitted",type:"Conference Paper",researchArea:["Computer Vision","OCR","Handwritten Text Recognition","Deep Learning"],abstract:"Non-Latin handwritten character recognition (HCR) remains significantly understudied, with most existing approaches treating the problem as generic image classification. We introduce LipiNet, a unified multi-script architecture that explicitly incorporates script-geometric structural priors through Persistent Scaffold Injection (PSI) and complementary architectural components for spatial reasoning. Across fourteen benchmarks spanning eight writing systems, LipiNet consistently outperforms existing baselines while using only 3.9M parameters, demonstrating that explicitly encoding script geometry yields both higher accuracy and improved parameter efficiency.",pdf:null,code:null,poster:null,slides:null,project:"lipinet",keywords:["OCR","HTR","Structural Priors","CNN","Multi-Script Recognition"]},{id:"hydroponics-rl",title:"Adaptive Reinforcement Learning for Autonomous Hydroponic Nutrient and Environment Control",authors:["Ashim Shrestha","..."],venue:null,year:2026,status:"In Preparation",type:"Research Paper",researchArea:["Reinforcement Learning","IoT","Precision Agriculture","Cyber-Physical Systems"],abstract:"This work investigates reinforcement learning for adaptive hydroponic nutrient dosing and environmental control. The proposed system combines sensor-driven state estimation with autonomous control policies to optimize plant growth while minimizing manual intervention in controlled-environment agriculture.",pdf:null,code:null,poster:null,slides:null,project:"growlab",keywords:["RL","Hydroponics","IoT","Smart Agriculture"]},{id:"3dfacearc",title:"3DFaceARC: A Self-Supervised Graph Neural Network Framework for Monocular 3D Face Reconstruction",authors:["Ashim Shrestha"],venue:null,year:2026,status:"In Preparation",type:"Research Paper",researchArea:["Computer Vision","3D Vision","Graph Neural Networks","Self-Supervised Learning"],abstract:"3DFaceARC is an end-to-end self-supervised framework for reconstructing high-fidelity 3D face models from unconstrained single-view RGB images without requiring any 3D supervision. The framework integrates a ResNet50 encoder, Basel Face Model decoder, Graph Attention Network refinement, automatic pseudo-landmark generation, and a seven-loss self-supervised optimization strategy to produce realistic 3D facial geometry from ordinary photographs.",pdf:null,code:null,poster:null,slides:null,project:"3dfacearc",keywords:["3D Reconstruction","GNN","Graph Attention","Computer Vision","Self-Supervised Learning"]},{id:"ancient-script-fsl",title:"Preserving Nepal's Script Heritage: Few-Shot Learning of Nepali Ancient Scripts",authors:["Ashim Shrestha","..."],venue:null,year:2026,status:"In Preparation",type:"Research Paper",researchArea:["Few-Shot Learning","Computer Vision","OCR","Digital Heritage"],abstract:"This work introduces a dataset comprising 8,200 handwritten character images spanning 328 classes from seven ancient Nepali scripts. We evaluate multiple few-shot learning algorithms including Prototypical Networks, Relation Networks, Laplacian-Shot, and Simple-Shot, demonstrating strong recognition performance in extremely low-resource settings while contributing toward the preservation of Nepal's historical manuscript heritage.",pdf:null,code:null,poster:null,slides:null,project:"ancient-script-fsl",keywords:["Few-Shot Learning","OCR","Cultural Heritage","Low Resource AI"]}],v=new Map(y.map(e=>[e.slug,e])),k=new Map(g.map(e=>[e.slug,e])),S=(e=[],n)=>e.map(t=>n.get(t)).filter(Boolean),P=[...g].sort((e,n)=>e.date<n.date?1:-1),A=e=>w.filter(n=>(n.researchArea||[]).some(t=>t.toLowerCase()===e.toLowerCase()));function C(e=""){return String(e).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g,"").replace(/[^\p{L}\p{N}\s-]/gu,"").trim().replace(/\s+/g,"-").replace(/-+/g,"-")}function L(e=""){return e.replace(/[#>*_`|[\]()-]/g," ").split(/\s+/).filter(Boolean).length}const O=e=>Math.max(1,Math.round(L(e)/200)),R=(e="")=>e.replace(/^\s*#{1,2} [^\n]*\n+/,"");function G(e){if(!e)return"";const[n,t,i]=e.split("-").map(Number);return new Date(n,(t||1)-1,i||1).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}function M(e){if(!e)return"";if(!/^\d{4}-\d{2}$/.test(e))return e;const[n,t]=e.split("-").map(Number);return new Date(n,t-1).toLocaleDateString("en-GB",{month:"short",year:"numeric"})}function b(e=[]){const n=e.filter(t=>t&&t.trim()!=="...");return{named:n,more:n.length<e.length}}function T(e){var d,u;if(e.bibtex)return e.bibtex;const{named:n,more:t}=b(e.authors),i=n.map(a=>{const r=a.trim().split(/\s+/);return r.length>1?`${r.at(-1)}, ${r.slice(0,-1).join(" ")}`:a}).concat(t?["others"]:[]).join(" and "),m=(n[0]||"anon").trim().split(/\s+/).at(-1).toLowerCase().replace(/[^a-z]/g,""),h=(e.title.toLowerCase().match(/[a-z]{4,}/g)||["paper"]).find(a=>!["with","from","that","this","into"].includes(a)),o=(d=e.status)==null?void 0:d.toLowerCase(),l=o==="submitted"&&e.venue?`Submitted to ${e.venue}`:o==="in preparation"?"In preparation":e.status||"",s=o==="published"||o==="accepted",c=s?(u=e.type)!=null&&u.toLowerCase().includes("conference")?"inproceedings":"article":"unpublished",p=[["title",`{${e.title}}`],i&&["author",`{${i}}`],s&&e.venue&&[c==="inproceedings"?"booktitle":"journal",`{${e.venue}}`],e.year&&["year",`{${e.year}}`],l&&!s&&["note",`{${l}}`]].filter(Boolean),f=Math.max(...p.map(([a])=>a.length));return`@${c}{${m}${e.year||""}${h},
${p.map(([a,r])=>`  ${a.padEnd(f)} = ${r}`).join(`,
`)}
}`}async function D(e){try{return await navigator.clipboard.writeText(e),!0}catch{try{const n=document.createElement("textarea");n.value=e,n.setAttribute("readonly",""),n.style.position="fixed",n.style.opacity="0",document.body.appendChild(n),n.select();const t=document.execCommand("copy");return n.remove(),t}catch{return!1}}}function I(e,n){const t=document.getElementById(e);t&&t.scrollIntoView({behavior:n?"auto":"smooth",block:"start"})}export{v as a,w as b,T as c,b as d,P as e,G as f,O as g,R as h,C as i,D as j,M as k,k as n,A as p,S as r,I as s};
