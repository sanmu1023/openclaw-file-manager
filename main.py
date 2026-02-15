from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel
from typing import List, Optional
import os
import shutil
import datetime
import json

app = FastAPI(title="OpenClaw File Manager", description="Web-based File Management System")

# Configuration
ROOT_DIR = os.path.expanduser("~")
BASE_URL = "/"

# Mount static files and templates
app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")

# Models
class FileOperation(BaseModel):
    source: str
    destination: Optional[str] = None
    new_name: Optional[str] = None

class RenameOperation(BaseModel):
    path: str
    new_name: str

def get_file_info(path: str) -> dict:
    """Get file or folder information"""
    try:
        full_path = os.path.join(ROOT_DIR, path.lstrip('/')) if path != "/" else ROOT_DIR
        stat = os.stat(full_path)
        is_dir = os.path.isdir(full_path)
        
        return {
            "name": os.path.basename(full_path) or "/",
            "path": path,
            "is_dir": is_dir,
            "size": stat.st_size if not is_dir else 0,
            "modified": datetime.datetime.fromtimestamp(stat.st_mtime).strftime("%Y-%m-%d %H:%M:%S"),
            "created": datetime.datetime.fromtimestamp(stat.st_ctime).strftime("%Y-%m-%d %H:%M:%S"),
            "permissions": oct(stat.st_mode)[-3:]
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

def get_dir_contents(path: str) -> List[dict]:
    """Get directory contents"""
    try:
        full_path = os.path.join(ROOT_DIR, path.lstrip('/')) if path != "/" else ROOT_DIR
        items = os.listdir(full_path)
        result = []
        
        for item in items:
            item_path = os.path.join(path, item).replace("\\", "/")
            try:
                info = get_file_info(item_path)
                result.append(info)
            except:
                continue
        
        # Sort: directories first, then by name
        result.sort(key=lambda x: (not x["is_dir"], x["name"].lower()))
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/", response_class=HTMLResponse)
async def root(request: Request):
    """Main page"""
    return templates.TemplateResponse("index.html", {"request": request})

@app.get("/api/files")
async def list_files(path: str = "/"):
    """List files in directory"""
    contents = get_dir_contents(path)
    return {
        "path": path,
        "items": contents,
        "total": len(contents),
        "dirs": len([i for i in contents if i["is_dir"]]),
        "files": len([i for i in contents if not i["is_dir"]])
    }

@app.get("/api/stats")
async def get_stats():
    """Get file statistics"""
    try:
        total_files = 0
        total_dirs = 0
        total_size = 0
        file_types = {}
        
        for root_dir, dirs, files in os.walk(ROOT_DIR):
            total_dirs += len(dirs)
            for f in files:
                total_files += 1
                try:
                    full_path = os.path.join(root_dir, f)
                    total_size += os.path.getsize(full_path)
                    ext = os.path.splitext(f)[1].lower() or "no extension"
                    file_types[ext] = file_types.get(ext, 0) + 1
                except:
                    continue
        
        return {
            "total_files": total_files,
            "total_dirs": total_dirs,
            "total_size": total_size,
            "size_formatted": format_size(total_size),
            "file_types": dict(sorted(file_types.items(), key=lambda x: x[1], reverse=True)[:10])
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

def format_size(size: int) -> str:
    """Format file size"""
    for unit in ['B', 'KB', 'MB', 'GB', 'TB']:
        if size < 1024.0:
            return f"{size:.2f} {unit}"
        size /= 1024.0
    return f"{size:.2f} PB"

@app.post("/api/rename")
async def rename_file(operation: RenameOperation):
    """Rename file or folder"""
    try:
        old_path = os.path.join(ROOT_DIR, operation.path.lstrip('/'))
        dir_path = os.path.dirname(old_path)
        new_path = os.path.join(dir_path, operation.new_name)
        
        if not os.path.exists(old_path):
            raise HTTPException(status_code=404, detail="Source not found")
        
        os.rename(old_path, new_path)
        return {"success": True, "message": f"Renamed to {operation.new_name}"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/delete")
async def delete_file(operation: FileOperation):
    """Delete file or folder"""
    try:
        full_path = os.path.join(ROOT_DIR, operation.source.lstrip('/'))
        
        if not os.path.exists(full_path):
            raise HTTPException(status_code=404, detail="Source not found")
        
        if os.path.isdir(full_path):
            shutil.rmtree(full_path)
        else:
            os.remove(full_path)
            
        return {"success": True, "message": "Deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/copy")
async def copy_file(operation: FileOperation):
    """Copy file or folder"""
    try:
        source = os.path.join(ROOT_DIR, operation.source.lstrip('/'))
        dest = os.path.join(ROOT_DIR, operation.destination.lstrip('/'))
        
        if not os.path.exists(source):
            raise HTTPException(status_code=404, detail="Source not found")
        
        if os.path.isdir(source):
            shutil.copytree(source, dest)
        else:
            shutil.copy2(source, dest)
            
        return {"success": True, "message": "Copied successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/move")
async def move_file(operation: FileOperation):
    """Move file or folder"""
    try:
        source = os.path.join(ROOT_DIR, operation.source.lstrip('/'))
        dest = os.path.join(ROOT_DIR, operation.destination.lstrip('/'))
        
        if not os.path.exists(source):
            raise HTTPException(status_code=404, detail="Source not found")
        
        shutil.move(source, dest)
        return {"success": True, "message": "Moved successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/breadcrumb/{path:path}")
async def get_breadcrumb(path: str = ""):
    """Get breadcrumb navigation"""
    parts = path.strip("/").split("/") if path else []
    breadcrumbs = []
    current_path = ""
    
    breadcrumbs.append({"name": "Home", "path": "/"})
    
    for part in parts:
        current_path = os.path.join(current_path, part).replace("\\", "/")
        breadcrumbs.append({"name": part, "path": current_path})
    
    return breadcrumbs

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
