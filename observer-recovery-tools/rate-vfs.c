#include <sqlite3.h>
#include <time.h>
#include <string.h>
#include <errno.h>

typedef struct { sqlite3_file front; sqlite3_file* inner; } Bounded;
static sqlite3_vfs *base;
static sqlite3_vfs bounded;
static sqlite3_int64 bytes;
#define SUB(f) (((Bounded*)f)->inner)
#define OP(f,n) SUB(f)->pMethods->n
static int closer(sqlite3_file*f){int rc=OP(f,xClose)(SUB(f));f->pMethods=0;return rc;}
static int reader(sqlite3_file*f,void*b,int n,sqlite3_int64 off){struct timespec t={n/(4*1048576),(long)(((long long)n%(4*1048576))*1000000000/(4*1048576))};while(nanosleep(&t,&t)&&errno==EINTR){}bytes+=n;return OP(f,xRead)(SUB(f),b,n,off);}
static int writer(sqlite3_file*f,const void*b,int n,sqlite3_int64 o){return SQLITE_READONLY;}
static int truncer(sqlite3_file*f,sqlite3_int64 n){return SQLITE_READONLY;}
static int syncer(sqlite3_file*f,int flags){return SQLITE_OK;}
static int sizef(sqlite3_file*f,sqlite3_int64*n){return OP(f,xFileSize)(SUB(f),n);}
static int lockf_(sqlite3_file*f,int n){return OP(f,xLock)(SUB(f),n);}
static int unlockf(sqlite3_file*f,int n){return OP(f,xUnlock)(SUB(f),n);}
static int reserved(sqlite3_file*f,int*n){return OP(f,xCheckReservedLock)(SUB(f),n);}
static int control(sqlite3_file*f,int op,void*p){return OP(f,xFileControl)(SUB(f),op,p);}
static int sector(sqlite3_file*f){return OP(f,xSectorSize)(SUB(f));}
static int device(sqlite3_file*f){return OP(f,xDeviceCharacteristics)(SUB(f));}
static const sqlite3_io_methods methods={1,closer,reader,writer,truncer,syncer,sizef,lockf_,unlockf,reserved,control,sector,device};
static int opener(sqlite3_vfs*v,const char*z,sqlite3_file*f,int flags,int*out){
 if(!(flags&SQLITE_OPEN_READONLY))return SQLITE_READONLY;Bounded*w=(Bounded*)f;w->inner=(sqlite3_file*)(w+1);int rc=base->xOpen(base,z,w->inner,flags,out);if(rc==SQLITE_OK)f->pMethods=&methods;return rc;
}
sqlite3_int64 bounded_read_count(void){return bytes;}
int register_bounded_vfs(void){base=sqlite3_vfs_find(0);bounded=*base;bounded.zName="old_table_capped_read";bounded.szOsFile=sizeof(Bounded)+base->szOsFile;bounded.xOpen=opener;return sqlite3_vfs_register(&bounded,0);}
