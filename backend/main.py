"""
Web文件管理系统 - 后端API
提供文件列表、复制、移动、重命名、删除等操作
"""
import os
import shutil
from pathlib import Path
from typing import List, Optional
from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, HTMLResponse
from pydantic import BaseModel
import json

app = FastAPI(title="Web文件管理系统")

# 配置根目录（限制在用户主目录）
ROOT_DIR = os.path.expanduser("~")

# 挂载前端静态文件
app.mount("/static", StaticFiles(directory="../frontend"), name="static")


class FileItem(BaseModel):
    name: str
    path: str
    is_dir: bool
    size: int
    modified: float


class CopyRequest(BaseModel):
    source: str
    destination: str


class MoveRequest(BaseModel):
    source: str
    destination: str


class RenameRequest(BaseModel):
    source: str
    new_name: str


class DeleteRequest(BaseModel):
    path: str


@app.get("/")
async def root():
    """返回前端页面"""
    return FileResponse("../frontend/index.html")


@app.get("/api/files", response_model=List[FileItem])
async def list_files(
    path: str = Query(default="", description="文件路径"),
    sort_by: str = Query(default="name", description="排序字段"),
    order: str = Query(default="asc", description="排序方向")
):
    """获取文件列表"""
    target_path = os.path.join(ROOT_DIR, path) if path else ROOT_DIR
    
    if not os.path.exists(target_path):
        raise HTTPException(status_code=404, detail="路径不存在")
    
    if not os.path.isdir(target_path):
        raise HTTPException(status_code=400, detail="路径不是目录")
    
    try:
        items = []
        for item in os.listdir(target_path):
            item_path = os.path.join(target_path, item)
            try:
                stat = os.stat(item_path)
                items.append(FileItem(
                    name=item,
                    path=os.path.relpath(item_path, ROOT_DIR),
                    is_dir=os.path.isdir(item_path),
                    size=stat.st_size if not os.path.isdir(item_path) else 0,
                    modified=stat.st_mtime
                ))
            except (PermissionError, FileNotFoundError):
                continue
        
        # 排序
        reverse = order == "desc"
        if sort_by == "size":
            items.sort(key=lambda x: x.size, reverse=reverse)
        elif sort_by == "modified":
            items.sort(key=lambda x: x.modified, reverse=reverse)
        else:
            # 目录优先排序
            items.sort(key=lambda x: (not x.is_dir, x.name.lower()), reverse=reverse)
        
        return items
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/files/stats")
async def get_stats(path: str = Query(default="")):
    """获取统计信息"""
    target_path = os.path.join(ROOT_DIR, path) if path else ROOT_DIR
    
    if not os.path.exists(target_path):
        raise HTTPException(status_code=404, detail="路径不存在")
    
    try:
        total_files = 0
        total_dirs = 0
        total_size = 0
        ext_stats = {}
        
        for root_dir, dirs, files in os.walk(target_path):
            total_dirs += len(dirs)
            for f in files:
                total_files += 1
                file_path = os.path.join(root_dir, f)
                try:
                    size = os.path.getsize(file_path)
                    total_size += size
                    ext = os.path.splitext(f)[1].lower() or "无扩展名"
                    if ext not in ext_stats:
                        ext_stats[ext] = {"count": 0, "size": 0}
                    ext_stats[ext]["count"] += 1
                    ext_stats[ext]["size"] += size
                except (PermissionError, FileNotFoundError):
                    continue
        
        return {
            "total_files": total_files,
            "total_dirs": total_dirs,
            "total_size": total_size,
            "ext_stats": ext_stats
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/files/copy")
async def copy_file(req: CopyRequest):
    """复制文件或目录"""
    source = os.path.join(ROOT_DIR, req.source)
    destination = os.path.join(ROOT_DIR, req.destination)
    
    if not os.path.exists(source):
        raise HTTPException(status_code=404, detail="源文件不存在")
    
    try:
        if os.path.isdir(source):
            shutil.copytree(source, destination)
        else:
            shutil.copy2(source, destination)
        return {"success": True, "message": "复制成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/files/move")
async def move_file(req: MoveRequest):
    """移动文件或目录"""
    source = os.path.join(ROOT_DIR, req.source)
    destination = os.path.join(ROOT_DIR, req.destination)
    
    if not os.path.exists(source):
        raise HTTPException(status_code=404, detail="源文件不存在")
    
    try:
        shutil.move(source, destination)
        return {"success": True, "message": "移动成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/files/rename")
async def rename_file(req: RenameRequest):
    """重命名文件或目录"""
    source = os.path.join(ROOT_DIR, req.source)
    parent = os.path.dirname(source)
    destination = os.path.join(parent, req.new_name)
    
    if not os.path.exists(source):
        raise HTTPException(status_code=404, detail="源文件不存在")
    
    try:
        os.rename(source, destination)
        return {"success": True, "message": "重命名成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/files/delete")
async def delete_file(req: DeleteRequest):
    """删除文件或目录"""
    target = os.path.join(ROOT_DIR, req.path)
    
    if not os.path.exists(target):
        raise HTTPException(status_code=404, detail="文件不存在")
    
    try:
        if os.path.isdir(target):
            shutil.rmtree(target)
        else:
            os.remove(target)
        return {"success": True, "message": "删除成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
