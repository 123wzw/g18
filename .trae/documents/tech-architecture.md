## 1. 架构设计

```mermaid
flowchart LR
    subgraph "前端 React"
        "A[提示词输入]" --- "B[线稿上传]"
        "B" --- "C[参数配置]"
        "C" --- "D[生成/下载]"
    end
    subgraph "后端 FastAPI"
        "E[API 路由]" --- "F[ControlNet 预处理]"
        "F" --- "G[SD1.5 + 像素LoRA 推理]"
        "G" --- "H[Base64 编码]"
    end
    subgraph "命令行工具"
        "I[gen.py CLI]"
    end
    "D" -->|"HTTP POST"| "E"
    "H" -->|"JSON Response"| "D"
    "I" -->|"函数调用"| "F"
```

## 2. 技术说明

- **前端**：React@18 + TypeScript + Tailwind CSS@3 + Vite
- **初始化工具**：vite-init（react-ts 模板）
- **后端**：Python FastAPI + diffusers + controlnet_aux
- **AI 模型**：Stable Diffusion 1.5 + 像素风格 LoRA + ControlNet (Canny & Lineart)
- **数据库**：无（纯推理服务，不持久化数据）
- **图片传输**：Base64 编码，JSON 响应

### 2.1 Python 依赖
| 包名 | 用途 |
|------|------|
| fastapi | Web 框架 |
| uvicorn | ASGI 服务器 |
| diffusers | Stable Diffusion 推理引擎 |
| transformers | HuggingFace 模型加载 |
| controlnet_aux | ControlNet 预处理器（Canny、Lineart） |
| torch | PyTorch 深度学习框架 |
| Pillow | 图片处理 |
| python-multipart | FastAPI 文件上传支持 |
| pydantic | 请求/响应数据验证 |

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 前端主页面（React SPA） |
| `/api/generate` | POST - 提交生成请求，返回 Base64 图片 |
| `/api/health` | GET - 健康检查，返回模型加载状态 |

## 4. API 定义

### POST /api/generate

**请求**（multipart/form-data）：
| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| prompt | string | 是 | 文本提示词 |
| sketch | file | 否 | 参考线稿图片（PNG/JPG） |
| controlnet_type | string | 否 | ControlNet 类型："canny" | "lineart"，默认 "canny" |
| num_inference_steps | integer | 否 | 采样步数，默认 30 |
| guidance_scale | float | 否 | CFG Scale，默认 7.5 |
| controlnet_conditioning_scale | float | 否 | ControlNet 权重，默认 1.0 |

**响应**：
```typescript
interface GenerateResponse {
  success: boolean;
  image_base64: string;  // Base64 编码的 PNG 图片
  prompt: string;
  parameters: {
    controlnet_type: string;
    num_inference_steps: number;
    guidance_scale: number;
    controlnet_conditioning_scale: number;
  };
}
```

### GET /api/health

**响应**：
```typescript
interface HealthResponse {
  status: "ok" | "loading" | "error";
  model_loaded: boolean;
  device: string;
}
```

## 5. 服务架构图

```mermaid
flowchart TD
    "A[FastAPI Controller]" --> "B[ImageService"
    "B" --> "C[ControlNet Preprocessor"
    "C" --> "D[SD Pipeline + LoRA"
    "D" --> "E[Base64 Encoder"
```

## 6. 项目目录结构

```
g18/
├── backend/
│   ├── main.py              # FastAPI 应用入口
│   ├── gen.py               # 命令行工具
│   ├── services/
│   │   └── image_service.py # 图片生成核心逻辑
│   ├── models/
│   │   └── schemas.py       # Pydantic 数据模型
│   └── requirements.txt     # Python 依赖
├── src/                     # React 前端（Vite 生成）
│   ├── components/
│   │   ├── PromptInput.tsx
│   │   ├── SketchUpload.tsx
│   │   ├── ParamConfig.tsx
│   │   ├── ResultDisplay.tsx
│   │   └── GenerateButton.tsx
│   ├── pages/
│   │   └── Home.tsx
│   ├── hooks/
│   │   └── useGenerate.ts
│   ├── App.tsx
│   └── main.tsx
├── package.json
├── vite.config.ts
└── tailwind.config.js
```
