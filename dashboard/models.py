from django.db import models
from django.core.validators import FileExtensionValidator

class Dataset(models.Model):
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    file = models.FileField(
        upload_to='datasets/',
        validators=[FileExtensionValidator(allowed_extensions=['csv'])]
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)
    columns = models.JSONField(default=dict)
    n_rows = models.IntegerField(default=0)
    n_columns = models.IntegerField(default=0)

    def save(self, *args, **kwargs):
        if self.file:
            df = pd.read_csv(self.file.path)
            self.n_rows, self.n_columns = df.shape
            
            # Store column types
            numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
            categorical_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
            
            self.columns = {
                'numeric': numeric_cols,
                'categorical': categorical_cols,
                'all': df.columns.tolist()
            }
        
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.n_rows} rows, {self.n_columns} cols)"