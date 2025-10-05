class ProgressManager:
    def __init__(self):
        self.progress = {}
        self.results = {}

    def store_result(self, task_id, result):
        """Store analysis result for a task"""
        self.results[task_id] = {
            'type': 'analysis',
            'data': result
        }

    def store_download_result(self, task_id, result_data):
        """Store download result for a task"""
        self.results[task_id] = {
            'type': 'download',
            'data': result_data
        }

    def update_progress(self, task_id, progress, message, status='in_progress'):
        """Update progress for a task"""
        self.progress[task_id] = {
            'progress': progress,
            'message': message,
            'status': status
        }

    def get_progress(self, task_id):
        """Get progress for a task"""
        return self.progress.get(task_id)

    def get_result(self, task_id):
        """Get result for a task"""
        return self.results.get(task_id)