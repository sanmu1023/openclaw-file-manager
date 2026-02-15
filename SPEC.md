# Web文件管理系统 - 规格说明书

## 1. 项目概述

- **项目名称**: Web文件管理系统 (Web File Manager)
- **项目类型**: Web应用 (后端API + 前端页面)
- **核心功能**: 提供Web界面进行文件浏览、复制、移动、重命名、删除等操作
- **目标用户**: 需要通过Web界面管理服务器文件的用户

## 2. 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | FastAPI + uvicorn |
| 前端 | HTML5 + CSS3 + JavaScript (原生) |
| 可视化 | ECharts |
| API风格 | RESTful |

## 3. 功能列表

### 3.1 后端API

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/files` | GET | 获取文件列表（支持路径、排序参数） |
| `/api/files/stats` | GET | 获取统计信息（文件数、大小） |
| `/api/files/copy` | POST | 复制文件/目录 |
| `/api/files/move` | POST | 移动文件/目录 |
| `/api/files/rename` | POST | 重命名文件/目录 |
| `/api/files/delete` | POST | 删除文件/目录 |

### 3.2 前端功能

| 功能 | 说明 |
|------|------|
| 文件浏览 | 以列表形式展示当前目录文件 |
| 路径导航 | 显示当前路径，支持点击切换目录 |
| 文件操作 | 复制、移动、重命名、删除按钮 |
| 统计报表 | ECharts展示文件类型分布、大小统计 |
| 响应式布局 | 完美适配手机端 |

## 4. 目录结构

```
web-file-manager/
├── backend/
│   ├── main.py          # FastAPI主程序
│   ├── requirements.txt # Python依赖
│   └── api/
│       └── files.py     # 文件操作API
├── frontend/
│   ├── index.html       # 主页面
│   ├── css/
│   │   └── style.css    # 样式文件
│   └── js/
│       └── app.js       # 前端逻辑
├── SPEC.md              # 本规格说明书
└── README.md            # 项目说明
```

## 5. 验收标准

- [ ] 后端API可以正常启动
- [ ] 前端页面可以正常访问
- [ ] 文件列表正确显示
- [ ] 复制、移动、重命名、删除功能正常
- [ ] 统计报表正常显示
- [ ] 移动端界面美观可用
