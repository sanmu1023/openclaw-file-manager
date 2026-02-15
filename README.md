# Web文件管理系统

一个基于 FastAPI + 原生 HTML/CSS/JS 的 Web 文件管理系统。

## 功能特性

- 📁 文件浏览 - 支持目录导航和文件列表展示
- 📋 文件操作 - 复制、移动、重命名、删除
- 📊 统计报表 - ECharts 可视化展示文件统计信息
- 📱 响应式设计 - 完美适配手机端
- 🎨 美观UI - 现代设计风格

## 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | FastAPI + uvicorn |
| 前端 | HTML5 + CSS3 + JavaScript |
| 可视化 | ECharts |

## 快速开始

### 1. 安装依赖

```bash
cd backend
pip install -r requirements.txt
```

### 2. 启动服务

```bash
python main.py
```

服务将在 http://0.0.0.0:8000 启动

### 3. 访问

打开浏览器访问 http://localhost:8000

## API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/files` | GET | 获取文件列表 |
| `/api/files/stats` | GET | 获取统计信息 |
| `/api/files/copy` | POST | 复制文件 |
| `/api/files/move` | POST | 移动文件 |
| `/api/files/rename` | POST | 重命名文件 |
| `/api/files/delete` | POST | 删除文件 |

## 项目结构

```
web-file-manager/
├── backend/
│   ├── main.py          # FastAPI 主程序
│   └── requirements.txt # 依赖
├── frontend/
│   ├── index.html       # 主页面
│   ├── css/style.css    # 样式
│   └── js/app.js        # 前端逻辑
├── SPEC.md              # 规格说明
└── README.md            # 本文件
```

## License

MIT
